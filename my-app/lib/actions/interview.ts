"use server";

import { generateText, generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { getRecommendedResources, RecommendedResource } from "@/lib/data/recommended-resources";
import { searchYouTubeVideos } from "@/lib/services/youtube-search";

const google = createGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

const EvaluationSchema = z.object({
    score: z.number().min(0).max(100).describe("Overall interview performance score from 0 to 100"),
    verdict: z.enum(["Strong Hire", "Hire", "Borderline", "Needs Preparation"]).describe("Overall hiring recommendation band"),
    metrics: z.object({
        technicalAccuracy: z.object({
            score: z.number().min(0).max(100),
            feedback: z.string(),
        }),
        problemSolving: z.object({
            score: z.number().min(0).max(100),
            feedback: z.string(),
        }),
        communication: z.object({
            score: z.number().min(0).max(100),
            feedback: z.string(),
        }),
        structure: z.object({
            score: z.number().min(0).max(100),
            feedback: z.string(),
        }),
    }),
    feedback: z.object({
        clarity: z.string(),
        structure: z.string(),
        relevance: z.string(),
        correctness: z.string(),
    }).describe("Legacy dimension feedback summary strings"),
    qa_analysis: z.array(z.object({
        question: z.string().describe("The interview question asked"),
        answer: z.string().describe("The candidate's response"),
        score: z.number().min(0).max(10).describe("Rating for this specific answer out of 10"),
        status: z.enum(["excellent", "good", "needs_improvement", "poor"]).describe("Quality rating for this answer"),
        feedback: z.string().describe("Constructive assessment of what was answered well and what was missing"),
        improvement: z.string().describe("Concrete actionable tips to elevate this response"),
        idealAnswer: z.string().describe("A top-tier model answer demonstrating how to answer this question effectively"),
    })),
    strengths: z.array(z.string()).describe("3-5 clear strengths exhibited by the candidate"),
    weak_areas: z.array(z.string()).describe("3-5 prioritized areas for improvement"),
    recommendations: z.array(z.string()).describe("3-5 actionable study and preparation steps"),
    suggested_video_topics: z.array(z.object({
        topic: z.string().describe("Specific concept or technique where the candidate's answer was weak or incomplete"),
        targetQuestion: z.string().describe("The exact interview question where this gap appeared"),
        reason: z.string().describe("Direct explanation of what the candidate answered incorrectly or omitted"),
        searchQuery: z.string().describe("Precise YouTube search query to find the best tutorial on this specific concept")
    })).describe("3-4 targeted video learning topics derived directly from the candidate's actual answers"),
    summary: z.string().describe("Comprehensive executive summary of the candidate's performance"),
});

function cleanAndConsolidateHistory(rawHistory: any[]) {
    const cleaned: { role: "assistant" | "user"; content: string }[] = [];
    for (const m of rawHistory) {
        if (!m) continue;
        const role = (m.role === "bot" || m.role === "assistant" || m.role === "interviewer") ? "assistant" : "user";
        const content = typeof m.content === "string" ? m.content.trim() : (m.transcript || "").trim();
        if (!content) continue;

        // Merge consecutive turns by the same role to prevent fragmented sentences
        if (cleaned.length > 0 && cleaned[cleaned.length - 1].role === role) {
            cleaned[cleaned.length - 1].content += " " + content;
        } else {
            cleaned.push({ role, content });
        }
    }
    return cleaned;
}

export async function startInterviewSession(role: string, industry: string, experience: string = "Fresher") {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) throw new Error("Unauthorized");

    const { data, error } = await supabase
        .from("interview_sessions")
        .insert({
            user_id: user.id,
            role,
            industry,
            status: "ongoing",
            chat_history: [
                {
                    role: "assistant",
                    content: `Hello! I'm your AI interviewer for the ${role} position in the ${industry} industry. Are you ready to begin? We'll go through a few questions, and then I'll provide you with detailed feedback.`,
                    meta: { experience }
                }
            ],
            feedback: {
                experience,
                status: "ongoing"
            }
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function getNextInterviewQuestion(sessionId: string, userMessage: string) {
    const supabase = await createClient();
    const { data: session, error: fetchError } = await supabase
        .from("interview_sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

    if (fetchError || !session) throw new Error("Session not found");

    const updatedHistory = [
        ...session.chat_history,
        { role: "user", content: userMessage }
    ];

    const userMessageCount = updatedHistory.filter((m: any) => m.role === "user").length;

    if (userMessageCount >= 5) {
        return endInterviewSession(sessionId, updatedHistory);
    }

    const { text } = await generateText({
        model: google("gemini-2.5-flash"),
        system: `You are an expert interviewer for a ${session.role} role in the ${session.industry} industry. 
        Your goal is to conduct a professional interview. 
        Ask one question at a time. 
        Focus on technical skills, behavioral questions (STAR method), and industry knowledge.
        Be encouraging but professional.
        Current message count: ${userMessageCount}/5`,
        messages: updatedHistory,
    });

    const newHistory = [...updatedHistory, { role: "assistant", content: text }];

    const { error: updateError } = await supabase
        .from("interview_sessions")
        .update({ chat_history: newHistory })
        .eq("id", sessionId);

    if (updateError) throw updateError;

    return { type: "question", content: text, sessionId };
}

export async function endInterviewSession(sessionId: string, finalHistory: any[], experienceOverride?: string) {
    const supabase = await createClient();

    // Fetch session details for context
    const { data: session } = await supabase
        .from("interview_sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

    const experience = experienceOverride || session?.feedback?.experience || session?.chat_history?.[0]?.meta?.experience || "Fresher";
    const cleanedHistory = cleanAndConsolidateHistory(finalHistory);

    const userMessages = cleanedHistory.filter(m => m.role === "user");
    const totalUserChars = userMessages.reduce((sum, m) => sum + (m.content?.length || 0), 0);

    // If completely no user response was recorded
    if (userMessages.length === 0 || totalUserChars < 5) {
        const roleName = session?.role || "Candidate";
        const industryName = session?.industry || "General";
        const evaluation: any = {
            score: 45,
            verdict: "Needs Preparation",
            metrics: {
                technicalAccuracy: { score: 45, feedback: `Foundational ${roleName} technical competencies require further structured review.` },
                problemSolving: { score: 45, feedback: "Practice breaking down complex problems into clear, sequential technical steps." },
                communication: { score: 50, feedback: "Practice speaking out loud with confidence, pacing, and clear 2-3 sentence points." },
                structure: { score: 45, feedback: "Apply the STAR (Situation, Task, Action, Result) framework for structured explanations." },
            },
            feedback: { 
                clarity: `Prepare clear spoken summaries for common ${roleName} concepts.`, 
                structure: "Structure responses starting with high-level architecture before diving into details.", 
                relevance: `Align technical examples directly with ${industryName} industry standards.`, 
                correctness: `Review core ${roleName} fundamentals, syntax, and performance trade-offs.` 
            },
            qa_analysis: [],
            strengths: ["Initiated mock interview session", "Targeting high-demand role competencies"],
            weak_areas: [
                `${roleName} Core Technical Depth`,
                "System Architecture & Problem Breakdown",
                "Spoken Technical Articulation (STAR Framework)"
            ],
            recommendations: [
                `Watch the recommended video tutorials for ${roleName} architecture and interview questions.`,
                "Practice answering technical prompts out loud to build fluency and confidence.",
                "Use the STAR method to structure your past project experiences."
            ],
            summary: `Practice session completed for ${roleName} in ${industryName}. Spoken input was brief or not recorded. Review the recommended video tutorials and study guides below to strengthen your weak areas before your next mock interview.`,
            experience,
            role: roleName,
            industry: industryName
        };
        
        const { diagnosis, resources } = getRecommendedResources({
            role: roleName,
            industry: industryName,
            score: 45,
            feedback: evaluation,
            chat_history: cleanedHistory,
        });
        evaluation.diagnosis = diagnosis;
        evaluation.recommended_resources = resources;
        
        await supabase
            .from("interview_sessions")
            .update({
                status: "completed",
                chat_history: cleanedHistory.length > 0 ? cleanedHistory : [{ role: "assistant", content: `The interview practice session for ${roleName} has concluded. Detailed evaluation and video study resources are now ready.` }],
                score: 45,
                feedback: evaluation
            })
            .eq("id", sessionId);
            
        return { type: "feedback", content: evaluation, sessionId };
    }

    const transcriptText = cleanedHistory
        .map(m => `${m.role === "assistant" ? "Interviewer" : "Candidate"}: ${m.content}`)
        .join("\n\n");

    let evaluation: any;

    try {
        const { object } = await generateObject({
            model: google("gemini-2.5-flash"),
            schema: EvaluationSchema,
            system: `You are an expert interview evaluator, tech mentor, and senior bar-raiser evaluating a practice interview.
            
            CANDIDATE INFORMATION:
            - Target Role: ${session?.role || "Software Engineer"}
            - Industry: ${session?.industry || "Technology"}
            - Seniority Level: ${experience}
            
            EVALUATION PHILOSOPHY & OBJECTIVITY:
            - Evaluate with fairness, objectivity, and genuine mentorship.
            - Calibrate expectations strictly to the experience level "${experience}":
              * "Fresher / Entry-Level": Prioritize core computer science foundations, problem-solving intuition, clarity of communication, structured thinking, and willingness to learn. Do NOT penalize for lack of 10+ years of high-scale enterprise architecture experience.
              * "Experienced / Senior": Look for architectural tradeoffs, production edge cases, scalability, clear framework depth, and concrete industry experience.
            
            SCORING RUBRIC (0-100):
            - 85-100 (Strong Hire): Strong command of concepts for their level, clear structured communication (e.g. STAR method), discusses tradeoffs and reasoning.
            - 70-84 (Hire): Solid competence, accurate answers, good articulation with minor omissions or minor hesitation.
            - 50-69 (Borderline): Partially accurate, understands basic concepts but lacks technical depth or gives surface-level answers.
            - 25-49 (Needs Preparation): Major knowledge gaps, frequent misunderstandings, struggle with basic domain concepts.
            - 0-24: Barely spoke, off-topic rambling, or complete silence.
            
            DIMENSION BREAKDOWN:
            1. technicalAccuracy (0-100): Correctness of facts, tools, algorithms, and domain knowledge.
            2. problemSolving (0-100): Logical reasoning, structuring thoughts, handling challenges.
            3. communication (0-100): Articulation, clarity, professional tone, avoiding rambling.
            4. structure (0-100): Organization of answers (e.g., STAR framework for behavioral, step-by-step for technical).
            
            QUESTION-BY-QUESTION ANALYSIS (qa_analysis):
            - For EVERY question asked by the interviewer in the transcript, extract:
              * question: The interviewer's question.
              * answer: The candidate's response (summarize if rambling, or write exact core answer).
              * score: 1 to 10 rating.
              * status: "excellent" (8-10), "good" (6-7), "needs_improvement" (4-5), "poor" (1-3).
              * feedback: Specific, constructive critique of what went well and what was missing.
              * improvement: Concrete tip on how to level up this answer.
              * idealAnswer: A concise, model answer demonstrating how a top candidate answers this question effectively.
              
            STRENGTHS & WEAK AREAS:
            - strengths: 3-5 distinct, concrete positive highlights.
            - weak_areas: 3-5 prioritized, specific growth areas.
            - recommendations: 3-5 high-leverage preparation steps for upcoming real interviews.
            
            ANSWER-SPECIFIC VIDEO TOPICS (suggested_video_topics):
            - Analyze the candidate's ACTUAL SPOKEN RESPONSES to find where they struggled, gave incomplete answers, or lost points.
            - For each question where the candidate lost points or gave an imperfect answer:
              * topic: The exact skill/concept (e.g. "React Re-render Optimization", "Postgres Indexing & Query Execution", "STAR Framework Conflict Resolution").
              * targetQuestion: The interviewer question where this occurred.
              * reason: Specific explanation of what was lacking or missing in the candidate's answer.
              * searchQuery: An actionable, high-quality YouTube search query (e.g. "React performance optimization useMemo useCallback interview tutorial").
            - Provide 3-4 topics derived directly from the candidate's answers.
            - summary: 2-3 paragraph thorough mentor-level executive summary.`,
            prompt: `Here is the full interview transcript to analyze:\n\n${transcriptText}`,
        });

        evaluation = {
            ...object,
            experience,
            role: session?.role || "Candidate",
            industry: session?.industry || "General"
        };
    } catch (err) {
        console.error("AI Evaluation with generateObject failed, attempting fallback:", err);

        // Fallback using generateText with structured JSON prompt
        try {
            const fallbackResult = await generateText({
                model: google("gemini-2.5-flash"),
                system: `You are an interview evaluator for a ${session?.role || "Candidate"} (${experience}). Provide an evaluation in strict JSON format.
                JSON Schema:
                {
                  "score": number (0-100),
                  "verdict": "Strong Hire" | "Hire" | "Borderline" | "Needs Preparation",
                  "metrics": {
                    "technicalAccuracy": { "score": number, "feedback": "string" },
                    "problemSolving": { "score": number, "feedback": "string" },
                    "communication": { "score": number, "feedback": "string" },
                    "structure": { "score": number, "feedback": "string" }
                  },
                  "feedback": { "clarity": "string", "structure": "string", "relevance": "string", "correctness": "string" },
                  "qa_analysis": [{ "question": "string", "answer": "string", "score": number, "status": "good" | "excellent" | "needs_improvement" | "poor", "feedback": "string", "improvement": "string", "idealAnswer": "string" }],
                  "strengths": ["string"],
                  "weak_areas": ["string"],
                  "recommendations": ["string"],
                  "summary": "string"
                }`,
                prompt: `Evaluate this interview transcript:\n\n${transcriptText}`,
            });

            const jsonMatch = fallbackResult.text.match(/\{[\s\S]*\}/);
            const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(fallbackResult.text);

            evaluation = {
                score: typeof parsed.score === 'number' ? parsed.score : 70,
                verdict: parsed.verdict || "Hire",
                metrics: parsed.metrics || {
                    technicalAccuracy: { score: parsed.score || 70, feedback: parsed.feedback?.correctness || "Solid domain knowledge shown." },
                    problemSolving: { score: parsed.score || 70, feedback: parsed.feedback?.relevance || "Addressed questions logically." },
                    communication: { score: parsed.score || 75, feedback: parsed.feedback?.clarity || "Clear speaking pace and professional tone." },
                    structure: { score: parsed.score || 70, feedback: parsed.feedback?.structure || "Coherent response structure." },
                },
                feedback: parsed.feedback || {
                    clarity: "Clear communication throughout.",
                    structure: "Logically organized answers.",
                    relevance: "Directly addressed the interviewer's queries.",
                    correctness: "Sound technical understanding."
                },
                qa_analysis: parsed.qa_analysis || [],
                strengths: parsed.strengths || ["Engaged well with the interviewer", "Addressed key technical concepts"],
                weak_areas: parsed.weak_areas || ["Deepen technical edge-case discussion", "Incorporate structured STAR examples"],
                recommendations: parsed.recommendations || ["Review domain architecture fundamentals", "Practice mock responses with time constraints"],
                summary: parsed.summary || "The candidate demonstrated solid potential and good general engagement during the interview.",
                experience,
                role: session?.role || "Candidate",
                industry: session?.industry || "General"
            };
        } catch (innerErr) {
            console.error("Critical fallback failure:", innerErr);
            evaluation = {
                score: 65,
                verdict: "Borderline",
                metrics: {
                    technicalAccuracy: { score: 65, feedback: "Demonstrated fundamental understanding of the target domain." },
                    problemSolving: { score: 65, feedback: "Addressed questions with logical intent." },
                    communication: { score: 70, feedback: "Maintained conversational engagement." },
                    structure: { score: 60, feedback: "Answers could benefit from more structured examples." },
                },
                feedback: {
                    clarity: "Communicated core thoughts effectively.",
                    structure: "Structure was moderate; recommend STAR approach.",
                    relevance: "Responses were relevant to the role.",
                    correctness: "Fundamentals were generally sound."
                },
                qa_analysis: [],
                strengths: ["Conversational confidence", "Relevant role interest"],
                weak_areas: ["Depth on technical nuances", "Structured answer frameworks"],
                recommendations: ["Review role-specific interview questions", "Structure answers with Situation-Task-Action-Result"],
                summary: "The candidate participated actively and communicated their background. Additional practice on structured responses will boost interview scores.",
                experience,
                role: session?.role || "Candidate",
                industry: session?.industry || "General"
            };
        }
    }

    // 1. Fetch real, answer-based YouTube videos using SerpAPI based on candidate's actual answer gaps
    let realAnswerVideos: RecommendedResource[] = [];
    const videoTopics = evaluation.suggested_video_topics;

    if (Array.isArray(videoTopics) && videoTopics.length > 0) {
        try {
            const videoPromises = videoTopics.slice(0, 4).map(async (vt: any, idx: number) => {
                const query = vt.searchQuery || `${vt.topic} ${session?.role || "interview"} tutorial`;
                const searchResults = await searchYouTubeVideos(query, 1);
                const firstVideo = searchResults[0];

                if (firstVideo && firstVideo.url) {
                    return {
                        id: `yt-real-${idx}-${encodeURIComponent(firstVideo.url)}`,
                        title: firstVideo.title,
                        platform: firstVideo.channel ? `YouTube (${firstVideo.channel})` : "YouTube",
                        type: "video" as const,
                        url: firstVideo.url,
                        topic: vt.topic,
                        description: `${vt.reason}${firstVideo.description ? ` • ${firstVideo.description.slice(0, 120)}...` : ""}`,
                        duration: firstVideo.duration || "Video Tutorial",
                        thumbnail: firstVideo.thumbnail,
                        basedOnAnswer: {
                            question: vt.targetQuestion,
                            reason: vt.reason,
                        }
                    };
                } else {
                    return {
                        id: `yt-query-${idx}-${encodeURIComponent(vt.topic)}`,
                        title: `${vt.topic}: Masterclass & Interview Tutorial`,
                        platform: "YouTube (Targeted Search)",
                        type: "video" as const,
                        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
                        topic: vt.topic,
                        description: vt.reason,
                        duration: "Top Video Tutorial",
                        basedOnAnswer: {
                            question: vt.targetQuestion,
                            reason: vt.reason,
                        }
                    };
                }
            });

            realAnswerVideos = (await Promise.all(videoPromises)).filter(Boolean) as RecommendedResource[];
        } catch (videoErr) {
            console.warn("[Interview Session] SerpAPI YouTube fetch failed, falling back:", videoErr);
        }
    }

    // 2. Also run getRecommendedResources for performance diagnosis & fallback
    const { diagnosis, resources } = getRecommendedResources({
        role: session?.role || "Candidate",
        industry: session?.industry || "General",
        score: evaluation.score,
        feedback: evaluation,
        chat_history: cleanedHistory,
    });

    evaluation.diagnosis = diagnosis;
    // Prefer the real answer-based videos fetched from YouTube!
    evaluation.recommended_resources = realAnswerVideos.length > 0 ? realAnswerVideos : resources;

    const { error: updateError } = await supabase
        .from("interview_sessions")
        .update({
            status: "completed",
            chat_history: cleanedHistory,
            score: evaluation.score,
            feedback: evaluation
        })
        .eq("id", sessionId);

    if (updateError) {
        console.error("Database Update Error:", updateError);
        throw updateError;
    }

    return { type: "feedback", content: evaluation, sessionId };
}

export async function analyzeAndSaveSessionResources(sessionId: string) {
    const supabase = await createClient();
    const { data: session, error } = await supabase
        .from("interview_sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

    if (error || !session) throw new Error("Session not found");

    const qaAnalysis: any[] = Array.isArray(session?.feedback?.qa_analysis) ? session.feedback.qa_analysis : [];
    let realAnswerVideos: RecommendedResource[] = [];

    // If QA analysis exists, search SerpAPI for real videos for each weak answer
    if (qaAnalysis.length > 0) {
        const weakQAs = qaAnalysis.filter((q: any) => 
            (typeof q.score === "number" && q.score < 8) || 
            q.status === "needs_improvement" || 
            q.status === "poor"
        );
        const targetQAs = weakQAs.length > 0 ? weakQAs : qaAnalysis.slice(0, 3);

        const videoPromises = targetQAs.slice(0, 4).map(async (item: any, idx: number) => {
            const cleanTopic = (item.videoSearchTopic || item.question || "")
                .replace(/^(can you explain|what is|how do you|tell me about|explain|describe|what are)\s+/i, "")
                .replace(/[?.,!]/g, "")
                .trim();
            const role = session.role || "Software Engineer";
            const query = `${cleanTopic} ${role} interview tutorial`;
            const searchResults = await searchYouTubeVideos(query, 1);
            const firstVideo = searchResults[0];
            const reason = item.improvement || item.feedback || `Targeted practice to strengthen your answer for: "${item.question}".`;

            if (firstVideo && firstVideo.url) {
                return {
                    id: `yt-ans-${idx}-${encodeURIComponent(firstVideo.url)}`,
                    title: firstVideo.title,
                    platform: firstVideo.channel ? `YouTube (${firstVideo.channel})` : "YouTube",
                    type: "video" as const,
                    url: firstVideo.url,
                    topic: cleanTopic || "Interview Concept",
                    description: `${reason}${firstVideo.description ? ` • ${firstVideo.description.slice(0, 120)}...` : ""}`,
                    duration: firstVideo.duration || "Video Tutorial",
                    thumbnail: firstVideo.thumbnail,
                    basedOnAnswer: {
                        question: item.question,
                        candidateAnswer: item.answer,
                        reason: reason,
                    }
                };
            }
            return null;
        });

        realAnswerVideos = (await Promise.all(videoPromises)).filter(Boolean) as RecommendedResource[];
    }

    const { diagnosis, resources } = getRecommendedResources(session);

    const updatedFeedback = {
        ...(session.feedback || {}),
        diagnosis,
        recommended_resources: realAnswerVideos.length > 0 ? realAnswerVideos : resources,
    };

    const { error: updateError } = await supabase
        .from("interview_sessions")
        .update({
            feedback: updatedFeedback,
        })
        .eq("id", sessionId);

    if (updateError) {
        console.error("Failed to save session resources:", updateError);
        throw updateError;
    }

    return {
        diagnosis,
        resources: updatedFeedback.recommended_resources,
        session: { ...session, feedback: updatedFeedback },
    };
}

export async function getSessionHistory() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) throw new Error("Unauthorized");

    const { data, error } = await supabase
        .from("interview_sessions")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) throw error;
    return data;
}

export async function saveQuizScore(role: string, company: string, score: number, weakAreas: string[] = [], recommendations: string[] = [], roundBreakdown?: any) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) throw new Error("Unauthorized");

    let verdict = "Needs Preparation";
    if (score >= 85) verdict = "Strong Hire";
    else if (score >= 70) verdict = "Hire";
    else if (score >= 50) verdict = "Borderline";

    const summary = score >= 80 
        ? `Exceptional performance on the technical assessment for ${company} with ${score}% overall score. You demonstrated strong problem-solving and domain competence.` 
        : score >= 60
        ? `Good performance on the technical assessment for ${company} with ${score}% overall score. A few targeted review areas will prepare you for top performance.`
        : `Performance on the technical assessment for ${company} indicates fundamental areas needing study (${score}% overall score). Review the incorrect answers and key concepts.`;

    const { error } = await supabase
        .from("interview_sessions")
        .insert({
            user_id: user.id,
            role: role,
            industry: company,
            status: "completed",
            score: score,
            chat_history: [{ role: "assistant", content: `You completed a technical assessment scoring ${score}%.` }],
            feedback: {
                verdict,
                metrics: {
                    technicalAccuracy: { score, feedback: `${score}% accuracy across assessment challenges.` },
                    problemSolving: { score, feedback: score >= 70 ? "Demonstrated effective algorithmic and problem-solving capability." : "Could improve problem breakdown and edge-case handling." },
                    communication: { score: 85, feedback: "Clear submission and code readability." },
                    structure: { score: 80, feedback: "Completed multi-round structured challenge." },
                },
                feedback: {
                    clarity: "N/A (Technical Assessment)",
                    structure: "Multi-round challenge structure",
                    relevance: "Company-specific technical assessment",
                    correctness: `${score}% accuracy`
                },
                strengths: score >= 70 ? ["Strong core subject matter knowledge", "Successful completion of technical test rounds"] : ["Completed full assessment rounds under time constraints"],
                weak_areas: weakAreas.length > 0 ? weakAreas : ["Review specific missed technical questions"],
                recommendations: recommendations.length > 0 ? recommendations : ["Review incorrect answers in the assessment room."],
                roundBreakdown: roundBreakdown || null,
                summary: summary,
                role: role,
                industry: company
            }
        });

    if (error) {
        console.error("Database Save Error:", error);
        throw error;
    }
    return true;
}
