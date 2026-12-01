"use client"

import CairnAgentsLanding from "@/components/ui/cairn-agents-landing"
import { EMBER_PROPS } from "../../src/data/defaults"
import { submitSubscribe, submitTalk } from "../../src/lib/api"

// The same page reprinted for a patient-access clinic network on the warm ember palette.
export default function DemoEmber({ initialPath = "/" }: { initialPath?: string }) {
  return <CairnAgentsLanding {...EMBER_PROPS} initialPath={initialPath} onTalk={submitTalk} onSubscribe={submitSubscribe} />
}
