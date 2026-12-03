export interface RecommendedResource {
    id: string;
    title: string;
    platform: string;
    type: "video" | "course" | "guide" | "practice";
    url: string;
    topic: string;
    description: string;
    duration?: string;
    thumbnailColor?: string;
    thumbnail?: string;
    basedOnAnswer?: {
        question: string;
        candidateAnswer?: string;
        reason: string;
    };
}

export interface PerformanceDiagnosis {
    primaryWeakness: "communication" | "technical" | "problem-solving" | "structure";
    categoryTitle: string;
    summary: string;
    actionableAdvice: string;
}

// Curated high-yield video tutorials and learning resources mapped by category
export const TOPIC_RESOURCE_MAP: Record<string, RecommendedResource[]> = {
    // 1. Communication & Behavioral (When communication/articulation/STAR method is weak)
    "communication": [
        {
            id: "comm-1",
            title: "Mastering the STAR Method for Behavioral & Technical Interviews",
            platform: "YouTube (Dan Croitor)",
            type: "video",
            url: "https://www.youtube.com/watch?v=8Qfe0jQxWtw",
            topic: "STAR Framework",
            description: "How to structure Situation, Task, Action, and Result with quantifiable business impact without rambling.",
            duration: "22 mins"
        },
        {
            id: "comm-2",
            title: "How to Think Out Loud During Technical & Coding Interviews",
            platform: "YouTube (Exponent)",
            type: "video",
            url: "https://www.youtube.com/watch?v=5bId344n41A",
            topic: "Verbal Articulation",
            description: "Real mock interview demonstration showing how candidates clearly clarify requirements and communicate trade-offs.",
            duration: "28 mins"
        },
        {
            id: "comm-3",
            title: "Cracking Behavioral Questions: Body Language, Pacing & Confidence",
            platform: "YouTube (Jeff Su)",
            type: "video",
            url: "https://www.youtube.com/watch?v=vVhkmsn8T_4",
            topic: "Executive Presence",
            description: "Practical speaking formulas to avoid filler words, deliver crisp answers, and leave a strong impression.",
            duration: "18 mins"
        }
    ],

    // 2. Problem Solving & Algorithmic Thinking (When analytical reasoning/problem solving is weak)
    "problem-solving": [
        {
            id: "ps-1",
            title: "How to Approach Any Technical Problem: 5-Step Framework",
            platform: "YouTube (NeetCode)",
            type: "video",
            url: "https://www.youtube.com/watch?v=Q_1M2JQUgHY",
            topic: "Problem Solving Framework",
            description: "Step-by-step methodology to break down unfamiliar questions, evaluate edge cases, and devise optimal solutions.",
            duration: "30 mins"
        },
        {
            id: "ps-2",
            title: "Algorithmic Patterns & Edge-Case Analysis Masterclass",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=Mo4vesaut8g",
            topic: "Algorithmic Analysis",
            description: "Deep dive into time/space complexity trade-offs, two-pointers, sliding window, and graph traversals.",
            duration: "1.2 hours"
        },
        {
            id: "ps-3",
            title: "Debugging & Thinking Through Failure Modes in Production",
            platform: "YouTube (Fireship)",
            type: "video",
            url: "https://www.youtube.com/watch?v=8aGhZQkoFbQ",
            topic: "Root Cause Analysis",
            description: "How to identify bottlenecks, diagnose memory leaks, and articulate debugging hypotheses systematically.",
            duration: "15 mins"
        }
    ],

    // 3. Structure & Response Organization (When answer organization is weak)
    "structure": [
        {
            id: "struct-1",
            title: "How to Answer Interview Questions with High-Level to Low-Level Framing",
            platform: "YouTube (Exponent)",
            type: "video",
            url: "https://www.youtube.com/watch?v=9g0Hsk_Yv7o",
            topic: "Response Structuring",
            description: "Techniques for starting with an executive summary, structuring options, and leading the interviewer through your logic.",
            duration: "20 mins"
        },
        {
            id: "struct-2",
            title: "Systematic Technical Storytelling: The PREP & STAR Frameworks",
            platform: "YouTube (Harvard Business Review)",
            type: "video",
            url: "https://www.youtube.com/watch?v=pP6kH_y73-s",
            topic: "Structured Delivery",
            description: "Point-Reason-Example-Point technique for persuasive, structured answers to technical architecture questions.",
            duration: "15 mins"
        }
    ],

    // 4. Frontend & Web Development (When role is Frontend / React / Web)
    "frontend": [
        {
            id: "fe-1",
            title: "React Performance Optimization, Re-renders & Advanced Hooks",
            platform: "YouTube (Web Dev Simplified)",
            type: "video",
            url: "https://www.youtube.com/watch?v=0ZJgIjIuY7U",
            topic: "React Performance",
            description: "Master useMemo, useCallback, React.memo, virtualized lists, and Core Web Vitals profiling.",
            duration: "45 mins"
        },
        {
            id: "fe-2",
            title: "Frontend Architecture & System Design Interview Questions",
            platform: "GreatFrontend",
            type: "guide",
            url: "https://www.greatfrontend.com/system-design",
            topic: "Frontend Architecture",
            description: "Real-world frontend design: infinite scrolling, client caching, offline sync, and component modularity.",
            duration: "Self-paced"
        },
        {
            id: "fe-3",
            title: "Modern JavaScript Engine: Event Loop, Microtasks & Closures",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=FSs_JYwnAdI",
            topic: "JavaScript Internals",
            description: "In-depth breakdown of execution contexts, scopes, asynchronous event loops, and DOM rendering pipelines.",
            duration: "50 mins"
        }
    ],

    // 5. Backend & APIs (When role is Backend / APIs / Node / Python)
    "backend": [
        {
            id: "be-1",
            title: "Backend Engineering Masterclass: Protocols, Sockets & APIs",
            platform: "YouTube (Hussein Nasser)",
            type: "video",
            url: "https://www.youtube.com/watch?v=7py1V84xI_M",
            topic: "Backend Protocols & APIs",
            description: "Deep dive into HTTP/2, WebSockets, gRPC, TCP vs UDP, connection pooling, and payload serialization.",
            duration: "1.5 hours"
        },
        {
            id: "be-2",
            title: "Database Indexing, ACID Isolation & SQL Query Optimization",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=HbbeBxKw4vA",
            topic: "Databases & Storage",
            description: "B-Trees vs LSM Trees, Postgres query optimization, EXPLAIN ANALYZE, deadlocks, and connection pooling.",
            duration: "1 hour"
        },
        {
            id: "be-3",
            title: "Scalable API Security: OAuth2, JWTs & Rate Limiting",
            platform: "Roadmap.sh",
            type: "guide",
            url: "https://roadmap.sh/backend",
            topic: "API Architecture",
            description: "Definitive backend engineering roadmap covering authentication, caching strategies, and service resilience.",
            duration: "Guide"
        }
    ],

    // 6. QA & Software Testing (When role is QA / SDET)
    "qa": [
        {
            id: "qa-1",
            title: "Software Testing & Automation Engineering Full Course",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=vmgfl9bM9u4",
            topic: "QA Automation & Strategy",
            description: "Unit testing, integration testing, E2E test suites (Playwright/Cypress), boundary value analysis, and CI/CD testing.",
            duration: "2 hours"
        },
        {
            id: "qa-2",
            title: "Test Automation Architecture: Page Object Model & Flaky Tests",
            platform: "YouTube (ExecuteAutomation)",
            type: "video",
            url: "https://www.youtube.com/watch?v=L25s_qP7o0E",
            topic: "Test Architecture",
            description: "Designing maintainable automated regression suites, mocking network payloads, and parallelizing test runs.",
            duration: "40 mins"
        }
    ],

    // 7. DevOps & Cloud (When role is DevOps / Cloud / SRE)
    "devops": [
        {
            id: "devops-1",
            title: "Docker & Kubernetes Full Practical Guide for Engineers",
            platform: "YouTube (TechWorld with Nana)",
            type: "video",
            url: "https://www.youtube.com/watch?v=3c-iBn73dDE",
            topic: "Containers & Orchestration",
            description: "Pods, Deployments, Services, Ingress controllers, Helm charts, and production zero-downtime rollouts.",
            duration: "3 hours"
        },
        {
            id: "devops-2",
            title: "CI/CD Pipeline Design with GitHub Actions & Infrastructure as Code",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=R8_veQiYBjI",
            topic: "CI/CD & IaC",
            description: "Automated linting, container builds, security scans, and Terraform infrastructure provisioning.",
            duration: "1.5 hours"
        }
    ],

    // 8. System Design & Distributed Architecture (ONLY for System Architects, Principal Engineers, or when System Design was specifically tested)
    "system-design": [
        {
            id: "sd-1",
            title: "System Design for Beginners: Architecture Patterns",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=m8Icp_Cid5o",
            topic: "System Architecture",
            description: "Covers load balancing, caching, database sharding, microservices vs monoliths, and API gateways.",
            duration: "1.5 hours"
        },
        {
            id: "sd-2",
            title: "Distributed Systems & Scalable Architecture Blueprints",
            platform: "ByteByteGo",
            type: "course",
            url: "https://bytebytego.com/",
            topic: "Scalability Patterns",
            description: "Step-by-step visual blueprints for scaling distributed systems to millions of concurrent requests.",
            duration: "Self-paced"
        }
    ],

    // 9. Mobile App Development (When role is Mobile / iOS / Android / Flutter)
    "mobile": [
        {
            id: "mob-1",
            title: "Mobile App Architecture & State Management (Flutter / React Native)",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=VPvVD8t02U8",
            topic: "Mobile Architecture",
            description: "Offline-first data synchronization, local caching (SQLite/Hive), background workers, and performance profiling.",
            duration: "1.5 hours"
        }
    ],

    // 10. Data & AI (When role is Data / Machine Learning / AI)
    "data-ai": [
        {
            id: "ai-1",
            title: "Machine Learning Engineering & LLM Systems",
            platform: "YouTube (Andrej Karpathy)",
            type: "video",
            url: "https://www.youtube.com/watch?v=kCc8FmEb1nY",
            topic: "AI & Neural Networks",
            description: "From building micrograd to Transformer attention mechanisms and modern generative AI architectures.",
            duration: "2 hours"
        },
        {
            id: "ai-2",
            title: "SQL & Data Pipeline Optimization for High-Scale Analytics",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=HXV3zeRR3h4",
            topic: "Data Engineering",
            description: "Window functions, partitioning, query planning, and ETL pipeline design.",
            duration: "1 hour"
        }
    ],

    // 11. Cybersecurity (When role is Security / Pen Tester / SOC)
    "cybersecurity": [
        {
            id: "sec-1",
            title: "Web Security & OWASP Top 10 Vulnerabilities Explained",
            platform: "YouTube (freeCodeCamp)",
            type: "video",
            url: "https://www.youtube.com/watch?v=2_lqwMm1CqA",
            topic: "Application Security",
            description: "Hands-on analysis of SQL Injection, XSS, CSRF, SSRF, IDOR, and secure credential handling.",
            duration: "1.5 hours"
        }
    ],

    // 12. Product Management & Business Tech
    "product": [
        {
            id: "pm-1",
            title: "Product Sense, Frameworks & Metrics for PM Interviews",
            platform: "YouTube (Exponent)",
            type: "video",
            url: "https://www.youtube.com/watch?v=wXW01o19aVw",
            topic: "Product Sense & Execution",
            description: "How to structure product design questions, prioritize user personas, and define North Star metrics.",
            duration: "35 mins"
        }
    ]
};

/**
 * Analyzes the candidate's actual session performance (metrics, scores, transcript, role)
 * and diagnoses whether the primary bottleneck was technical accuracy, communication,
 * problem solving, or structure.
 */
export function analyzeSessionPerformance(session: any): PerformanceDiagnosis {
    const feedback = session?.feedback || {};
    const metrics = feedback.metrics || {};
    const role = (session?.role || feedback.role || "Candidate").trim();

    const techScore = typeof metrics.technicalAccuracy?.score === "number" ? metrics.technicalAccuracy.score : (session?.score ?? 70);
    const commScore = typeof metrics.communication?.score === "number" ? metrics.communication.score : 70;
    const problemScore = typeof metrics.problemSolving?.score === "number" ? metrics.problemSolving.score : 70;
    const structScore = typeof metrics.structure?.score === "number" ? metrics.structure.score : 70;

    // Check if the candidate's communication was explicitly low or lower than technical knowledge
    if (commScore < techScore && commScore <= 70) {
        return {
            primaryWeakness: "communication",
            categoryTitle: "Communication & Verbal Articulation",
            summary: "Your technical awareness is present, but interview scoring was heavily impacted by conversational delivery, pacing, or lack of structured examples.",
            actionableAdvice: "Practice framing answers with the STAR (Situation, Task, Action, Result) method and speaking out loud with concise 2-3 sentence summaries."
        };
    }

    // Check if problem solving was the weakest dimension
    if (problemScore < techScore && problemScore <= 70) {
        return {
            primaryWeakness: "problem-solving",
            categoryTitle: "Problem Solving & Analytical Reasoning",
            summary: "Your answers lacked systematic edge-case evaluation and problem breakdown before jumping into implementation.",
            actionableAdvice: "Practice asking clarifying questions, stating your assumptions out loud, and evaluating trade-offs before proposing a solution."
        };
    }

    // Check if answer structure was the weakest dimension
    if (structScore < techScore && structScore <= 70) {
        return {
            primaryWeakness: "structure",
            categoryTitle: "Response Structure & Executive Framing",
            summary: "Responses were somewhat fragmented or lacked a clear top-down roadmap before detailing technical mechanics.",
            actionableAdvice: "Lead with an executive summary answering the question directly, followed by 2-3 supporting pillars."
        };
    }

    // Otherwise, technical depth in their specific role is the primary focus
    return {
        primaryWeakness: "technical",
        categoryTitle: `Technical Depth & Concepts in ${role}`,
        summary: `Your delivery was engaged, but deeper technical accuracy, framework mastery, and edge cases in ${role} are required for top-tier hiring bands.`,
        actionableAdvice: `Review core ${role} technical fundamentals, performance optimization, and architectural best practices.`
    };
}

/**
 * Returns tailored learning resources based on the DIAGNOSED weakness and the candidate's actual role.
 * NEVER blindly defaults to System Design!
 */
export function getRecommendedResources(
    session: any
): { diagnosis: PerformanceDiagnosis; resources: RecommendedResource[] } {
    const diagnosis = analyzeSessionPerformance(session);
    const role = (session?.role || session?.feedback?.role || "").toLowerCase();
    const industry = (session?.industry || session?.feedback?.industry || "").toLowerCase();
    const weakAreas: string[] = session?.feedback?.weak_areas || [];

    // 1. If session already has stored answer-based recommendations in DB, use them!
    const stored = session?.feedback?.recommended_resources;
    if (Array.isArray(stored) && stored.length > 0) {
        return {
            diagnosis,
            resources: stored
        };
    }

    const resources: RecommendedResource[] = [];

    // 2. Extract DYNAMIC resources directly from the candidate's actual answers (qa_analysis)
    const qaAnalysis: any[] = Array.isArray(session?.feedback?.qa_analysis) ? session.feedback.qa_analysis : [];
    if (qaAnalysis.length > 0) {
        // Find questions where the candidate lost points or received constructive feedback
        const weakQAs = qaAnalysis.filter((q: any) => 
            (typeof q.score === "number" && q.score < 8) || 
            q.status === "needs_improvement" || 
            q.status === "poor"
        );

        const targetQAs = weakQAs.length > 0 ? weakQAs : qaAnalysis.slice(0, 3);

        for (let i = 0; i < targetQAs.length && resources.length < 4; i++) {
            const item = targetQAs[i];
            const cleanTopic = (item.videoSearchTopic || item.question || "")
                .replace(/^(can you explain|what is|how do you|tell me about|explain|describe|what are)\s+/i, "")
                .replace(/[?.,!]/g, "")
                .trim();

            const roleContext = session?.role || "Software Engineer";
            const searchQuery = `${cleanTopic} ${roleContext} interview tutorial`;
            const reason = item.improvement || item.feedback || `Targeted practice to strengthen your answer for: "${item.question}".`;

            resources.push({
                id: `ans-res-${i}-${encodeURIComponent(cleanTopic || "topic")}`,
                title: `${cleanTopic || roleContext}: Video Tutorial & Interview Masterclass`,
                platform: "YouTube (Targeted for Your Answer)",
                type: "video",
                url: `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`,
                topic: cleanTopic || "Interview Concept",
                description: reason,
                duration: "Top Video Tutorial",
                basedOnAnswer: {
                    question: item.question,
                    candidateAnswer: item.answer,
                    reason: reason,
                }
            });
        }
    }

    // 3. If primary weakness is COMMUNICATION, recommend communication mastery!
    if (diagnosis.primaryWeakness === "communication") {
        resources.push(...TOPIC_RESOURCE_MAP["communication"]);
        if (role.includes("front") || role.includes("react")) {
            resources.push(TOPIC_RESOURCE_MAP["frontend"][0]);
        } else if (role.includes("back") || role.includes("api")) {
            resources.push(TOPIC_RESOURCE_MAP["backend"][0]);
        } else if (role.includes("qa") || role.includes("test")) {
            resources.push(TOPIC_RESOURCE_MAP["qa"][0]);
        }
    }
    // 4. If primary weakness is PROBLEM SOLVING, recommend problem-solving & analytical frameworks!
    else if (diagnosis.primaryWeakness === "problem-solving") {
        resources.push(...TOPIC_RESOURCE_MAP["problem-solving"]);
        resources.push(TOPIC_RESOURCE_MAP["communication"][1]);
    }
    // 5. If primary weakness is STRUCTURE, recommend answer structuring & PREP method!
    else if (diagnosis.primaryWeakness === "structure") {
        resources.push(...TOPIC_RESOURCE_MAP["structure"]);
        resources.push(TOPIC_RESOURCE_MAP["communication"][0]);
    }
    // 6. If primary weakness is TECHNICAL, map to their EXACT role domain (NOT System Design)!
    else {
        if (role.includes("front") || role.includes("react") || role.includes("web") || role.includes("ui")) {
            resources.push(...TOPIC_RESOURCE_MAP["frontend"]);
        } else if (role.includes("qa") || role.includes("sdet") || role.includes("test")) {
            resources.push(...TOPIC_RESOURCE_MAP["qa"]);
        } else if (role.includes("devops") || role.includes("cloud") || role.includes("sre") || role.includes("infra")) {
            resources.push(...TOPIC_RESOURCE_MAP["devops"]);
        } else if (role.includes("data") || role.includes("ai") || role.includes("machine learning") || role.includes("ml")) {
            resources.push(...TOPIC_RESOURCE_MAP["data-ai"]);
        } else if (role.includes("mobile") || role.includes("android") || role.includes("ios") || role.includes("flutter")) {
            resources.push(...TOPIC_RESOURCE_MAP["mobile"]);
        } else if (role.includes("security") || role.includes("pen") || role.includes("soc")) {
            resources.push(...TOPIC_RESOURCE_MAP["cybersecurity"]);
        } else if (role.includes("product") || role.includes("pm") || role.includes("business analyst") || role.includes("scrum")) {
            resources.push(...TOPIC_RESOURCE_MAP["product"]);
        } else if (role.includes("architect") || role.includes("system design") || role.includes("principal")) {
            resources.push(...TOPIC_RESOURCE_MAP["system-design"]);
        } else if (role.includes("back") || role.includes("node") || role.includes("python") || role.includes("java") || role.includes("api") || role.includes("database")) {
            resources.push(...TOPIC_RESOURCE_MAP["backend"]);
        } else {
            resources.push(TOPIC_RESOURCE_MAP["backend"][0]);
            resources.push(TOPIC_RESOURCE_MAP["frontend"][0]);
            resources.push(TOPIC_RESOURCE_MAP["problem-solving"][0]);
        }
    }

    // Add dynamic YouTube search cards for any specific technical weak points detected
    for (const weak of weakAreas.slice(0, 2)) {
        if (weak && !weak.toLowerCase().includes("microphone") && !weak.toLowerCase().includes("connectivity")) {
            const cleanTopic = weak.replace(/[•\-_]/g, "").trim();
            resources.push({
                id: `dynamic-${encodeURIComponent(cleanTopic)}`,
                title: `${cleanTopic}: Complete Video Tutorial & Interview Guide`,
                platform: "YouTube (Curated Search)",
                type: "video",
                url: `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanTopic + " interview tutorial")}`,
                topic: cleanTopic,
                description: `Watch top-rated video walkthroughs and problem breakdowns specifically covering ${cleanTopic}.`,
                duration: "Top Video Results"
            });
        }
    }

    // Deduplicate and return top 4 items
    const seen = new Set<string>();
    const deduplicated: RecommendedResource[] = [];
    for (const r of resources) {
        if (!seen.has(r.id)) {
            seen.add(r.id);
            deduplicated.push(r);
        }
    }

    return {
        diagnosis,
        resources: deduplicated.slice(0, 4)
    };
}
