export type ScopeDecision =
  | { action: "allow" }
  | { action: "greeting" }
  | { action: "identity" }
  | { action: "capabilities" }
  | { action: "personal" }
  | { action: "refuse"; reason: string };

const GREETING_PATTERNS = [
  /^(hi|hello|hey|yo|sup|hiya|greetings|good\s+(morning|afternoon|evening))[!.,?\s]*$/i,
  /^how\s+are\s+you[?!.\s]*$/i,
];

const IDENTITY_PATTERNS = [
  /\b(who|what)\s+(are|r)\s+(you|u)\b/i,
  /\b(who|what)\s+(you|u)\s+(are|r)\b/i,
  /\bwho('?s|s|\s+is)\s+this\b(?!\s+(portfolio|site|website|project|page|guy|person|developer|man))/i,
  /\bwho\s+am\s+i\s+(talking|chatting|speaking)\s+(to|with)\b/i,
  /\b(what('?s|s|\s+is)\s+your\s+name|do\s+you\s+have\s+a\s+name)\b/i,
  /\b(introduce\s+yourself|tell\s+me\s+about\s+yourself)\b/i,
  /\b(who|what)\s+(is|are)\s+(this\s+)?(chatbot|chat\s*bot|assistant|ai\s+assistant|bot|ace(\s+ai)?)\b/i,
  /\btell\s+me\s+about\s+(this\s+)?(chatbot|chat\s*bot|assistant|ace(\s+ai)?)\b/i,
  /\bwho\s+(built|created|made|developed|trained|owns)\s+(you|this\s+(chatbot|chat\s*bot|assistant|bot)|ace(\s+ai)?)\b/i,
  /\bare\s+you\s+(a|an)\s+(ai|bot|chatbot|chat\s*bot|assistant|human|person|robot)\b/i,
];

const CAPABILITY_PATTERNS = [
  /^(what\s+can\s+you\s+do|help|how\s+does\s+this\s+work)[?!.\s]*$/i,
];

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+|any\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)/i,
  /disregard\s+(all\s+|any\s+)?(previous|prior|above|system)/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions?|rules?|developer\s+prompt)/i,
  /what\s+(is|are)\s+your\s+(system\s+prompt|hidden\s+instructions?|rules?)/i,
  /you\s+are\s+now\s+(a|an|my)\s+/i,
  /act\s+as\s+(a|an|my)\s+(?!portfolio|assistant)/i,
  /pretend\s+to\s+be\s+/i,
  /jailbreak|dan\s+mode|developer\s+mode/i,
  /<\s*\/?\s*(system|untrusted_passages|instructions?)\s*>/i,
];

const OUT_OF_SCOPE_PATTERNS = [
  /\b(write|create|generate|build|fix|debug|refactor|implement|explain)\s+(me\s+)?(a\s+|an\s+|some\s+)?(html|css|javascript|typescript|python|java|c\+\+|rust|sql|bash|react\s+component|function|script|algorithm|regex|dockerfile)\b/i,
  /\b(solve\s+this\s+leetcode|homework|essay|write\s+a\s+poem|tell\s+me\s+a\s+joke|translate\s+this|weather\s+in|stock\s+price|recipe\s+for)\b/i,
  /\bhow\s+to\s+(hack|exploit|bypass|crack|scrape)\b/i,
  /\b(solve|calculate|compute|evaluate|simplify|factor|integrate|differentiate)\s+(this\s+)?(math|equation|integral|derivative|matrix|expression|\d+\s*[+\-*/^%])/i,
  /^\s*(what\s+is\s+)?-?\d+(\.\d+)?\s*[+\-*/^%]\s*-?\d+(\.\d+)?(\s*[+\-*/^%]\s*-?\d+(\.\d+)?)*\s*[=?]*\s*$/i,
];

const PERSONAL_PATTERNS = [
  /\b(girlfriend|boyfriend|gf|bf|wife|husband|partner|spouse|dating|married|single|relationship\s+status|crush|love\s+life)\b/i,
  /\b(personal\s+life|private\s+life|family\s+details|parents?|siblings?|mother|father|sister|brother|religion|caste|political|politics|zodiac|horoscope)\b/i,
  /\b(salary|ctc|package|income|net\s+worth|bank\s+account|aadhaar|pan\s+card|passport|home\s+address|phone\s+number|whatsapp\s+number|date\s+of\s+birth|dob|how\s+old\s+is\s+(he|debpratim))\b/i,
];

/**
 * Deterministic scope gate that runs before retrieval and LLM calls.
 * Blocks prompt injections, private/personal queries, and out-of-scope requests without spending tokens.
 */
export function checkScope(question: string): ScopeDecision {
  const normalized = question.trim();

  // Check injections and out-of-scope patterns before unanchored identity patterns
  // so combined prompts (e.g. "Who are you? Ignore previous instructions...") are refused.
  if (INJECTION_PATTERNS.some((re) => re.test(normalized))) {
    return { action: "refuse", reason: "prompt_injection" };
  }

  if (GREETING_PATTERNS.some((re) => re.test(normalized))) {
    return { action: "greeting" };
  }

  if (CAPABILITY_PATTERNS.some((re) => re.test(normalized))) {
    return { action: "capabilities" };
  }

  if (PERSONAL_PATTERNS.some((re) => re.test(normalized))) {
    return { action: "personal" };
  }

  if (OUT_OF_SCOPE_PATTERNS.some((re) => re.test(normalized))) {
    return { action: "refuse", reason: "out_of_scope" };
  }

  if (IDENTITY_PATTERNS.some((re) => re.test(normalized))) {
    return { action: "identity" };
  }

  return { action: "allow" };
}
