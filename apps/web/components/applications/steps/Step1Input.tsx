"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Loader2, Sparkles } from "lucide-react";
import { useParseJD } from "@/hooks/useParseJD";
import type { ParsedJD } from "@repo/types";

interface Step1Props {
  onParsed: (result: ParsedJD, rawText: string) => void;
}

const PLACEHOLDER = `Paste the full job description here. For example:

Software Engineer, Payments
Stripe | San Francisco, CA or Remote

We're looking for a backend engineer to join our payments infrastructure team...`;

export function Step1Input({ onParsed }: Step1Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const parseJD = useParseJD();

  async function handleParse() {
    setError("");
    if (text.trim().length < 20) {
      setError("Please paste a job description (minimum 20 characters).");
      return;
    }
    try {
      const result = await parseJD.mutateAsync({
        input: text.trim(),
        inputType: "text",
      });
      onParsed(result, text.trim());
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e?.message ?? "Failed to parse job description. Please try again.");
    }
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="text">
        <TabsList className="w-full">
          <TabsTrigger value="text" className="flex-1">
            Paste Job Description
          </TabsTrigger>
          <Tooltip>
            <TooltipTrigger asChild>
              <TabsTrigger value="url" disabled className="flex-1 cursor-not-allowed opacity-50">
                Paste URL
              </TabsTrigger>
            </TooltipTrigger>
            <TooltipContent>URL parsing coming in Phase 4</TooltipContent>
          </Tooltip>
        </TabsList>

        <TabsContent value="text" className="mt-4 space-y-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={PLACEHOLDER}
            className="min-h-[220px] text-sm font-mono resize-none leading-relaxed"
            autoFocus
          />

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <Button
            onClick={handleParse}
            disabled={parseJD.isPending || text.trim().length < 10}
            className="w-full bg-indigo-600 hover:bg-indigo-700 h-10"
          >
            {parseJD.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing job description…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Parse with AI
              </>
            )}
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
}
