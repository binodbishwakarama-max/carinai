"use client"

import CairnAgentsLanding from "@/components/ui/cairn-agents-landing"
import { submitSubscribe, submitTalk } from "../../src/lib/api"

export default function Demo({ initialPath = "/" }: { initialPath?: string }) {
  return <CairnAgentsLanding initialPath={initialPath} onTalk={submitTalk} onSubscribe={submitSubscribe} />
}
