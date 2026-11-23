"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Vapi from "@vapi-ai/web";

type CallStatus = "inactive" | "loading" | "active";

export const useVapi = () => {
  const vapiPublicKey = (process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY || "")
    .trim()
    .replace(/^["']|["']$/g, "");

  const assistantId = (process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || "")
    .trim()
    .replace(/^["']|["']$/g, "");

  const [isCalling, setIsCalling] = useState(false);
  const [callStatus, setCallStatus] = useState<CallStatus>("inactive");
  const [loadingStage, setLoadingStage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const vapiRef = useRef<Vapi | null>(null);

  useEffect(() => {
    if (!vapiPublicKey) {
      console.warn("Vapi Public Key is missing");
      return;
    }

    const vapi = new Vapi(vapiPublicKey);
    vapiRef.current = vapi;

    const getFriendlyStageMessage = (stage: string) => {
      switch (stage) {
        case "web-call-creation":
          return "Creating interview session...";
        case "daily-call-object-creation":
          return "Initializing voice room...";
        case "daily-join":
          return "Connecting voice channel...";
        case "audio-processing-setup":
          return "Setting up audio...";
        default:
          return "Connecting to AI interviewer...";
      }
    };

    const onCallStartProgress = (progress: any) => {
      console.log("Vapi call-start-progress:", progress);
      if (progress?.stage) {
        setLoadingStage(progress.stage);
        setStatusMessage(getFriendlyStageMessage(progress.stage));
      }
    };

    const onCallStart = () => {
      console.log("Vapi call started");
      setCallStatus("active");
      setIsCalling(true);
      setLoadingStage(null);
      setStatusMessage(null);
      setErrorMessage(null);
    };

    const onCallEnd = () => {
      console.log("Vapi call ended");
      setCallStatus("inactive");
      setIsCalling(false);
      setLoadingStage(null);
      setStatusMessage(null);
    };

    const onMessage = (message: any) => {
      setMessages((prev) => [...prev, message]);
    };

    const onError = (error: any) => {
      // Common "ejected" message when meeting ends normally on server side
      const isRoutineEjection = 
        error?.type === "ejected" || 
        error?.error?.type === "ejected" || 
        (typeof error?.message === 'object' && error?.message?.type === 'ejected');

      if (isRoutineEjection) {
        console.log("Vapi meeting ended normally (ejected).");
        setCallStatus("inactive");
        setIsCalling(false);
        setLoadingStage(null);
        setStatusMessage(null);
        return;
      }

      console.error(">>> VAPI_ERROR_DEBUG_V1 <<<");

      // Try to print the most useful nested fields too
      const info: any = {};
      if (error) {
        for (const key of Object.getOwnPropertyNames(error)) info[key] = error[key];
        if (error.error) info.error = error.error;
        if (error.response) info.response = error.response;
        if (error.data) info.data = error.data;
      }

      console.error("Detailed Error Object:", info);
      
      const rawMessage = error?.message || info?.error?.message || info?.data?.message;
      const message = typeof rawMessage === 'object' ? JSON.stringify(rawMessage) : rawMessage;
      console.error("Error message:", message);

      setCallStatus("inactive");
      setIsCalling(false);
      setLoadingStage(null);
      setStatusMessage(null);
      setErrorMessage(typeof message === "string" ? message : "Failed to connect to the interviewer.");
    };

    vapi.on("call-start-progress", onCallStartProgress);
    vapi.on("call-start", onCallStart);
    vapi.on("call-end", onCallEnd);
    vapi.on("message", onMessage);
    vapi.on("error", onError);

    console.log("Initializing Vapi...");
    console.log(
      "Vapi Public Key (masked):",
      `${vapiPublicKey.slice(0, 4)}...${vapiPublicKey.slice(-4)}`
    );
    console.log(
      "Assistant ID (masked):",
      assistantId ? `${assistantId.slice(0, 4)}...${assistantId.slice(-4)}` : "MISSING"
    );

    return () => {
      // IMPORTANT in React 18 Strict Mode: remove listeners to avoid duplicates
      try {
        vapi.off("call-start-progress", onCallStartProgress);
        vapi.off("call-start", onCallStart);
        vapi.off("call-end", onCallEnd);
        vapi.off("message", onMessage);
        vapi.off("error", onError);
      } catch { }

      vapi.stop();
      vapiRef.current = null;
    };
  }, [vapiPublicKey, assistantId]);

  const startCall = useCallback(
    async (overrides?: any) => {
      const vapi = vapiRef.current;
      if (!vapi) {
        console.error("Vapi instance not initialized");
        return;
      }
      if (!assistantId) {
        console.error("Assistant ID is missing - check env NEXT_PUBLIC_VAPI_ASSISTANT_ID");
        setCallStatus("inactive");
        setErrorMessage("Missing Vapi Assistant ID in environment configuration.");
        return;
      }

      setCallStatus("loading");
      setStatusMessage("Connecting to AI interviewer...");
      setErrorMessage(null);
      console.log("Starting Vapi call with assistant:", assistantId);

      // Helpful: detect accidental bad override shapes
      if (overrides?.assistant?.assistantId) {
        console.warn(
          "Your overrides contain overrides.assistant.assistantId — this often causes 400. " +
          "Pass assistantId as the FIRST argument only."
        );
      }

      try {
        // vapi.start() is async → await it
        await vapi.start(assistantId, overrides);
      } catch (err: any) {
        console.error("startCall() promise rejected:", err);
        setCallStatus("inactive");
        setIsCalling(false);
        setLoadingStage(null);
        setStatusMessage(null);
        setErrorMessage(err?.message || "Failed to establish call connection.");
      }
    },
    [assistantId]
  );

  const stopCall = useCallback(() => {
    vapiRef.current?.stop();
    setCallStatus("inactive");
    setIsCalling(false);
    setLoadingStage(null);
    setStatusMessage(null);
  }, []);

  const toggleCall = useCallback(
    async (overrides?: any) => {
      if (isCalling) stopCall();
      else await startCall(overrides);
    },
    [isCalling, startCall, stopCall]
  );

  return {
    isCalling,
    callStatus,
    loadingStage,
    statusMessage,
    errorMessage,
    setErrorMessage,
    messages,
    startCall,
    stopCall,
    toggleCall,
    vapi: vapiRef.current,
  };
};
