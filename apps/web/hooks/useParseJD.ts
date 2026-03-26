import { useMutation } from "@tanstack/react-query";
import { applicationsApi } from "@/lib/api";
import type { ParseJDInput } from "@repo/types";

export function useParseJD() {
  return useMutation({
    mutationFn: (body: ParseJDInput) => applicationsApi.parse(body),
  });
}
