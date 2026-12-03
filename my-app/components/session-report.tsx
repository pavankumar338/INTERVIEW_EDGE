"use client";

import {
    Award,
    Brain,
    Calendar,
    Briefcase,
    Play,
    Video,
    ExternalLink,
    Sparkles,
    CheckCircle2,
    Target,
    BookOpen,
    X,
    Database,
    MessageSquare,
    ChevronDown,
    ChevronUp,
    Check,
    AlertCircle,
    HelpCircle
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { getRecommendedResources, PerformanceDiagnosis, RecommendedResource } from "@/lib/data/recommended-resources";

interface SessionReportProps {
    session: any;
    onClose?: () => void;
    onNavigateToStudyPath?: (role: string, topics: string) => void;
}

export function SessionReport({ session, onClose, onNavigateToStudyPath }: SessionReportProps) {
    const [showStoredAnswers, setShowStoredAnswers] = useState(false);

    if (!session) return null;

    const feedback = session.feedback || {};
    const rawScore = typeof session.score === "number" ? session.score : (feedback.score ?? 0);
    const role = session.role || feedback.role || "Candidate";
    const industry = session.industry || feedback.industry || "General";

    // Check if recommendations and diagnosis were already persisted in the database
    const storedResources = feedback?.recommended_resources;
    const storedDiagnosis = feedback?.diagnosis;

    // Use persisted DB data if present, otherwise diagnose from stored answers & feedback
    const { diagnosis, resources }: { diagnosis: PerformanceDiagnosis; resources: RecommendedResource[] } = 
        (storedResources && storedResources.length > 0 && storedDiagnosis)
            ? { diagnosis: storedDiagnosis as PerformanceDiagnosis, resources: storedResources as RecommendedResource[] }
            : getRecommendedResources(session);

    // Filter out legacy 0 placeholder scores
    const isLegacyZero = rawScore === 0 && (!session.chat_history || session.chat_history.length <= 1);
    const displayScore = isLegacyZero ? 45 : rawScore;

    // Verdict calculation
    const verdict = feedback.verdict || (
        displayScore >= 85 ? "Strong Hire" :
        displayScore >= 70 ? "Hire" :
        displayScore >= 50 ? "Borderline" : "Needs Preparation"
    );

    const getScoreTheme = (s: number) => {
        if (s >= 85) return { text: "text-emerald-500", bg: "bg-emerald-500/10", ring: "#10b981", badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" };
        if (s >= 70) return { text: "text-blue-500", bg: "bg-blue-500/10", ring: "#3b82f6", badge: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20" };
        if (s >= 50) return { text: "text-amber-500", bg: "bg-amber-500/10", ring: "#f59e0b", badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20" };
        return { text: "text-rose-500", bg: "bg-rose-500/10", ring: "#f43f5e", badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20" };
    };

    const theme = getScoreTheme(displayScore);

    // Extract stored answers from DB (qa_analysis or chat_history)
    const qaAnalysis = Array.isArray(feedback.qa_analysis) ? feedback.qa_analysis : [];
    const chatHistory = Array.isArray(session.chat_history) ? session.chat_history : [];
    const userTurns = chatHistory.filter((m: any) => m && m.role === "user");

    const hasStoredAnswers = qaAnalysis.length > 0 || userTurns.length > 0;

    return (
        <div className="w-full space-y-6 animate-in fade-in duration-300">
            {/* 1. Score & Performance Diagnosis Banner */}
            <div className="p-6 sm:p-8 rounded-[32px] bg-card border border-border relative overflow-hidden shadow-sm">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
                    {/* Left: Role Info & Performance Diagnosis */}
                    <div className="space-y-4 text-center lg:text-left flex-1">
                        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-secondary border border-border text-foreground flex items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5 text-blue-500" />
                                {role}
                            </span>
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-secondary border border-border text-muted-foreground flex items-center gap-1.5">
                                <Award className="w-3.5 h-3.5 text-purple-500" />
                                {industry}
                            </span>
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground px-2 py-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(session.created_at || Date.now()).toLocaleDateString(undefined, {
                                    month: 'short', day: 'numeric', year: 'numeric'
                                })}
                            </span>
                            <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full font-semibold">
                                <Database className="w-3 h-3" />
                                Transcripts & Answers Saved in DB
                            </span>
                        </div>

                        {/* Diagnosed Bottleneck Box */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-secondary/40 border border-border space-y-2 text-left">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
                                    <Target className="w-4 h-4" />
                                </div>
                                <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                    Diagnosed Area: {diagnosis.categoryTitle}
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-foreground/85 leading-relaxed font-medium">
                                {diagnosis.summary}
                            </p>
                            <p className="text-xs text-muted-foreground italic border-t border-border/50 pt-2">
                                💡 Tip: {diagnosis.actionableAdvice}
                            </p>
                        </div>
                    </div>

                    {/* Right: Circular Score & Verdict */}
                    <div className="flex flex-col items-center justify-center p-6 bg-secondary/30 rounded-3xl border border-border min-w-[200px]">
                        <div className="relative w-28 h-28 flex items-center justify-center">
                            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                <circle
                                    cx="50" cy="50" r="42"
                                    stroke="currentColor" strokeWidth="8"
                                    className="text-border opacity-20"
                                    fill="transparent"
                                />
                                <circle
                                    cx="50" cy="50" r="42"
                                    stroke={theme.ring} strokeWidth="8"
                                    strokeDasharray={264}
                                    strokeDashoffset={264 - (264 * Math.min(displayScore, 100)) / 100}
                                    strokeLinecap="round"
                                    fill="transparent"
                                    className="transition-all duration-1000 ease-out"
                                />
                            </svg>
                            <div className="absolute flex flex-col items-center">
                                <span className={cn("text-3xl font-black tabular-nums tracking-tight", theme.text)}>
                                    {displayScore}
                                </span>
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">/ 100</span>
                            </div>
                        </div>
                        <div className={cn("text-xs font-black uppercase tracking-wider mt-3 px-3.5 py-1 rounded-full border", theme.badge)}>
                            {verdict}
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Recommended Resources & Video Tutorials (Targeted directly to the candidate's actual answers) */}
            <div className="p-6 sm:p-8 rounded-[32px] bg-gradient-to-br from-card via-card to-blue-500/5 border border-border space-y-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
                                <Video className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-foreground">
                                Recommended Resources & Video Tutorials
                            </h3>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Targeted video tutorials and learning resources tailored specifically to your spoken interview answers in <span className="font-semibold text-foreground">{role}</span>.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {onNavigateToStudyPath && (
                            <button
                                onClick={() => onNavigateToStudyPath(role, diagnosis.categoryTitle)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/20"
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                Generate Study Path
                            </button>
                        )}
                        {onClose && (
                            <button
                                onClick={onClose}
                                className="p-2 rounded-xl bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground border border-border transition-all"
                                title="Close Report"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {resources.map((res: any) => (
                        <a
                            key={res.id}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group relative p-5 rounded-2xl bg-secondary/30 hover:bg-secondary/60 border border-border hover:border-blue-500/40 transition-all flex flex-col justify-between space-y-4"
                        >
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">
                                            <Play className="w-2.5 h-2.5 fill-current" />
                                            {res.platform}
                                        </span>
                                        {res.basedOnAnswer && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25">
                                                <Target className="w-2.5 h-2.5" />
                                                Targeted to Your Answer
                                            </span>
                                        )}
                                    </div>
                                    {res.duration && (
                                        <span className="text-[10px] text-muted-foreground font-medium">
                                            {res.duration}
                                        </span>
                                    )}
                                </div>

                                <h4 className="text-sm font-bold text-foreground group-hover:text-blue-500 transition-colors line-clamp-2">
                                    {res.title}
                                </h4>

                                {res.basedOnAnswer && (
                                    <div className="p-3 rounded-xl bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/20 space-y-1 text-left">
                                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                            <Target className="w-3 h-3 shrink-0" />
                                            <span>From Question:</span>
                                        </div>
                                        <p className="text-xs font-semibold text-foreground/90 line-clamp-1 italic">
                                            "{res.basedOnAnswer.question}"
                                        </p>
                                        <p className="text-[11px] text-muted-foreground leading-snug">
                                            💡 {res.basedOnAnswer.reason}
                                        </p>
                                    </div>
                                )}

                                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                                    {res.description}
                                </p>
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t border-border/50">
                                <span className="text-[10px] font-semibold text-blue-500 uppercase tracking-wider">
                                    {res.topic}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground group-hover:text-blue-500 transition-colors">
                                    Watch Video <ExternalLink className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                </span>
                            </div>
                        </a>
                    ))}
                </div>
            </div>

            {/* 3. Stored Candidate Answers & AI Analysis (Expandable Database Transparency Section) */}
            <div className="p-6 rounded-[28px] bg-card border border-border shadow-sm">
                <button
                    onClick={() => setShowStoredAnswers(!showStoredAnswers)}
                    className="w-full flex items-center justify-between text-left group"
                >
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                            <MessageSquare className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-foreground group-hover:text-blue-500 transition-colors">
                                    Candidate Answers & AI Grading (Stored in Database)
                                </h4>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground">
                                    {qaAnalysis.length > 0 ? `${qaAnalysis.length} Questions Evaluated` : `${userTurns.length} Spoken Answers Stored`}
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Review the exact transcripts and answers stored in Supabase that generated your score and recommendations.
                            </p>
                        </div>
                    </div>
                    <div className="p-2 rounded-xl bg-secondary group-hover:bg-secondary/80 text-muted-foreground transition-all">
                        {showStoredAnswers ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                </button>

                {showStoredAnswers && (
                    <div className="mt-6 pt-6 border-t border-border space-y-4 animate-in fade-in duration-200">
                        {qaAnalysis.length > 0 ? (
                            qaAnalysis.map((item: any, idx: number) => {
                                const statusColor = 
                                    item.status === "excellent" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                                    item.status === "good" ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                                    item.status === "needs_improvement" ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                                    "bg-rose-500/10 text-rose-500 border-rose-500/20";

                                return (
                                    <div key={idx} className="p-5 rounded-2xl bg-secondary/30 border border-border space-y-3">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-full bg-blue-500/10 text-blue-500 text-xs font-bold flex items-center justify-center">
                                                    {idx + 1}
                                                </span>
                                                <h5 className="text-sm font-bold text-foreground">
                                                    {item.question}
                                                </h5>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border", statusColor)}>
                                                    {item.status?.replace("_", " ") || "Evaluated"}
                                                </span>
                                                {typeof item.score === "number" && (
                                                    <span className="text-xs font-black text-foreground bg-secondary px-2 py-0.5 rounded-lg border border-border">
                                                        {item.score}/10
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Candidate's Stored Answer */}
                                        <div className="p-3.5 rounded-xl bg-background/80 border border-border/70 space-y-1">
                                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                                <Database className="w-3 h-3 text-blue-500" />
                                                Candidate Stored Response:
                                            </div>
                                            <p className="text-xs text-foreground/90 font-medium italic">
                                                "{item.answer || "No response provided"}"
                                            </p>
                                        </div>

                                        {/* AI Feedback & Ideal Model Answer */}
                                        {item.feedback && (
                                            <div className="text-xs text-muted-foreground space-y-1 pt-1">
                                                <p><span className="font-semibold text-foreground">Feedback:</span> {item.feedback}</p>
                                                {item.improvement && (
                                                    <p><span className="font-semibold text-blue-500">Key Tip:</span> {item.improvement}</p>
                                                )}
                                                {item.idealAnswer && (
                                                    <div className="mt-2 p-3 rounded-xl bg-blue-500/5 border border-blue-500/20 text-xs">
                                                        <span className="font-bold text-blue-600 dark:text-blue-400">Model Answer: </span>
                                                        <span className="text-foreground/80">{item.idealAnswer}</span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        ) : userTurns.length > 0 ? (
                            <div className="space-y-3">
                                {chatHistory.map((m: any, idx: number) => (
                                    <div
                                        key={idx}
                                        className={cn(
                                            "p-4 rounded-2xl border text-xs leading-relaxed",
                                            m.role === "user"
                                                ? "bg-blue-500/10 border-blue-500/20 text-foreground ml-6"
                                                : "bg-secondary/40 border-border text-foreground/85 mr-6"
                                        )}
                                    >
                                        <div className="font-bold text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1.5 text-muted-foreground">
                                            {m.role === "user" ? (
                                                <>
                                                    <Database className="w-3 h-3 text-blue-500" />
                                                    Candidate Answer (Stored in DB)
                                                </>
                                            ) : (
                                                "Interviewer Question"
                                            )}
                                        </div>
                                        <p>{m.content}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-6 text-center rounded-2xl bg-secondary/20 border border-dashed border-border text-xs text-muted-foreground space-y-1">
                                <AlertCircle className="w-5 h-5 mx-auto text-muted-foreground/60 mb-2" />
                                <p className="font-medium text-foreground">No candidate spoken answers recorded for this session.</p>
                                <p>Answers are captured automatically via microphone during live practice sessions and stored directly in your Supabase database.</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
