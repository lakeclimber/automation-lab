"use strict"; window.AI_CURRICULUM = [
  {
    "id": "ai-basics",
    "title": "What is AI?",
    "time": "5 min",
    "problem": "Which tool actually solves your problem?",
    "notes": [
      "AI describes systems that perform tasks such as recognizing patterns, making predictions or generating content. Not every automated process is AI.",
      "A classifier labels something; a generative model creates content; a fixed workflow follows instructions. Choose the simplest tool that works.",
      "Check AI outputs before relying on them, and keep passwords, recovery codes and private information out of examples."
    ],
    "example": "A family wants flower photos organised. A classifier can label roses; then compare its predictions with known labels. A fixed script can move files once the labels are checked.",
    "q": [
      [
        "Easy",
        "Which tool drafts a greeting?",
        [
          "A generative model",
          "A backup",
          "A calculator"
        ],
        0,
        "A generative model produces text; review it before sharing."
      ],
      [
        "Intermediate",
        "Which action checks a classifier?",
        [
          "Give it only training images",
          "Test new images with known labels",
          "Trust confidence alone"
        ],
        1,
        "Unseen labelled examples test actual performance."
      ],
      [
        "Advanced",
        "Which approach safely checks a restored file?",
        [
          "Ask the chatbot",
          "Assume the upload worked",
          "Compare the original and returned fingerprints"
        ],
        2,
        "A real integrity check provides evidence without requiring AI."
      ]
    ]
  },
  {
    "id": "prompting",
    "title": "Ask AI a useful question",
    "time": "7 min",
    "problem": "A vague question gets a vague answer.",
    "notes": [
      "A prompt is the instruction or question you give an AI. Start by stating the task, relevant context and desired output.",
      "Give an example or a constraint when it improves the result. Do not include personal, confidential or identifying information.",
      "Review the draft and revise your prompt if the result is unclear. An excellent prompt cannot guarantee a true answer."
    ],
    "example": "Weak: “Help with my plants.” Stronger: “Explain three general reasons a houseplant’s leaves might yellow. Use simple English, list checks I can do, and say what information is missing. Do not guess the species.”",
    "q": [
      [
        "Easy",
        "Which prompt is clearer?",
        [
          "Help me",
          "Explain what a workflow is in three short sentences",
          "Do something"
        ],
        1,
        "It specifies both task and output."
      ],
      [
        "Intermediate",
        "You want an explanation for a child. What should you add?",
        [
          "Use simple words and one example",
          "Be more confident",
          "Ignore mistakes"
        ],
        0,
        "A clear audience and example guide the explanation."
      ],
      [
        "Advanced",
        "An AI gives a confident answer with no evidence. What next?",
        [
          "Make it sound more certain",
          "Ask again until it agrees",
          "Request the missing evidence, then check a reliable source"
        ],
        2,
        "Better prompting helps, but independent verification is essential."
      ]
    ]
  },
  {
    "id": "verify",
    "title": "Catch a wrong AI answer",
    "time": "8 min",
    "problem": "AI can sound convincing while getting a fact wrong.",
    "notes": [
      "A language model can produce a plausible answer without being correct. Confidence is not proof.",
      "Compare factual claims to trustworthy evidence. Prefer direct records, official sources and current information.",
      "If a source conflicts with the AI answer, mark the claim unresolved or correct it using the evidence. Do not invent missing facts."
    ],
    "example": "Fictional notice A: library closes at 4 pm on Friday. Fictional notice B: Saturday opens at 9 am. An AI says it closes at 6 pm on Friday. The 4 pm notice directly contradicts that answer; the Saturday notice is irrelevant.",
    "q": [
      [
        "Easy",
        "An AI says Friday closes at 6 pm. Notice A says 4 pm. Which time is supported?",
        [
          "6 pm",
          "4 pm",
          "Neither"
        ],
        1,
        "The supplied Friday notice supports 4 pm."
      ],
      [
        "Intermediate",
        "Which notice supports Saturday opening at 9 am?",
        [
          "Notice A",
          "Notice B",
          "Neither"
        ],
        1,
        "Notice B addresses the exact day and time."
      ],
      [
        "Advanced",
        "The notices have no date. You must travel today. What should you do?",
        [
          "Confirm the current hours before travelling",
          "Trust the AI's confidence",
          "Always choose the earlier time"
        ],
        0,
        "An undated notice may be stale; verify the current information."
      ]
    ]
  },
  {
    "id": "ai-safety",
    "title": "Recognise AI-assisted scams",
    "time": "6 min",
    "problem": "A convincing message or cloned voice asks for money or private data.",
    "notes": [
      "Pause when someone demands payment, secrecy or a verification code. Do not share one-time passwords, even if a caller sounds familiar.",
      "Verify the request using a separate trusted channel, such as a saved phone number. Children should ask a trusted adult.",
      "Share only the minimum information needed for an AI task. Remove names, identifiers, screenshots containing private data, and credentials."
    ],
    "example": "An unknown number sounds like your grandson and asks you to send money immediately and keep it secret. Do not pay or share codes. End the call and contact him using the number already saved on your phone. Ask a trusted family member if unsure.",
    "q": [
      [
        "Easy",
        "An app asks for a one-time verification code to claim a prize. What do you do?",
        [
          "Share it",
          "Don't share it; verify independently",
          "Ask the caller to repeat the request"
        ],
        1,
        "Such codes can authorise account actions. Never disclose one to an unknown requester."
      ],
      [
        "Intermediate",
        "An unknown caller sounds exactly like a relative and demands money. What is safest?",
        [
          "Pay now",
          "Ask for another voice recording",
          "Hang up and contact your relative on the saved number"
        ],
        2,
        "Voices can be copied, so verify through a separate trusted channel."
      ],
      [
        "Advanced",
        "You want AI to summarise a school timetable screenshot. Which input is safest?",
        [
          "Upload the whole screenshot, including names",
          "Copy only the class times, removing names and IDs",
          "Give AI your account password"
        ],
        1,
        "Use only the necessary information and protect personal data. Younger learners should involve a trusted adult."
      ]
    ],
    "sources": [
      [
        "FTC emergency scam guidance",
        "https://consumer.ftc.gov/articles/scammers-use-fake-emergencies-steal-your-money"
      ],
      [
        "UNICEF AI and children",
        "https://www.unicef.org/parenting/digital-parenting/how-approach-ai-children"
      ],
      [
        "Rakyat Digital",
        "https://rakyatdigital.gov.my/en/literacy-hub"
      ]
    ]
  },
  {
    "id": "check-sources",
    "title": "Resolve conflicting sources",
    "time": "7 min",
    "problem": "An AI confidently repeats an old notice that disagrees with a newer official one.",
    "notes": [
      "Check who published a claim, whether the source is relevant, and when it was updated.",
      "Compare conflicting evidence instead of automatically trusting the most confident answer.",
      "If equally relevant official sources conflict and you cannot establish which is current, explain the uncertainty and verify through an independent primary channel."
    ],
    "example": "Fictional official library notice updated 12 Dec: Sunday closed. Fictional repost dated 5 Nov: Sunday open. An AI says open with no source. The more recent official notice supports Sunday closed. If unsure, call the library using its verified number.",
    "q": [
      [
        "Easy",
        "A screenshot has no source. What should you do?",
        [
          "Share it immediately",
          "Treat it as unconfirmed",
          "Trust it because it has likes"
        ],
        1,
        "A screenshot alone may omit its context or be outdated."
      ],
      [
        "Intermediate",
        "Which source best supports the Sunday hours?",
        [
          "The old repost",
          "The newest official notice",
          "The AI's confidence"
        ],
        1,
        "Source authority, relevance and recency matter."
      ],
      [
        "Advanced",
        "Two official pages conflict and neither has a date. What should you do?",
        [
          "Choose your favourite",
          "Invent a third answer",
          "Flag the conflict and check another trusted primary channel"
        ],
        2,
        "It is better to report uncertainty than invent a resolution."
      ]
    ],
    "sources": [
      [
        "Digital Inquiry Group",
        "https://cor.inquirygroup.org/"
      ],
      [
        "Lateral reading lesson",
        "https://cor.inquirygroup.org/videos/intro-to-lateral-reading/"
      ]
    ]
  },
  {
    "id": "prompt-source",
    "title": "Prompt with a source",
    "time": "7 min",
    "problem": "A vague prompt gives generic advice that adds facts you never supplied.",
    "notes": [
      "Specify the goal, audience, output format and constraints. Supply trustworthy reference material when appropriate.",
      "Ask the model to distinguish facts from assumptions and say when information is missing.",
      "Check each output against the source. A prompt that asks for citations still does not guarantee accurate citations."
    ],
    "example": "Weak: Help me water my plant. Better: I'm new to gardening. Use only this care card to make a three-step checklist in plain English, max 60 words. Care card: check soil Monday and Friday; water only when top 2 cm are dry; keep in indirect light. Write unknown for missing details. Then ask which source detail supports each step.",
    "q": [
      [
        "Easy",
        "Which prompt best specifies audience and output?",
        [
          "Make a three-step checklist for a beginner",
          "Be smart",
          "Do anything"
        ],
        0,
        "The first prompt states a format and audience."
      ],
      [
        "Intermediate",
        "The answer is irrelevant. How should you improve the prompt?",
        [
          "Repeat the same prompt",
          "Add context, desired format and constraints",
          "Choose the longest answer"
        ],
        1,
        "Useful context and constraints improve relevance."
      ],
      [
        "Advanced",
        "AI invented a fertiliser schedule not on the care card. What should you do?",
        [
          "Accept it",
          "Delete the source",
          "Ask for a revision using only the card and flag unknown details"
        ],
        2,
        "Keep claims grounded in supplied evidence and check the revision."
      ]
    ],
    "sources": [
      [
        "Learn Prompting beginner guide",
        "https://learnprompting.org/docs/basics/introduction"
      ]
    ]
  }
];
