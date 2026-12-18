export type FaqLink = {
  text: string;
  href: string;
};

export type Faq = {
  id: string;
  question: string;
  answer: string;
  keywords: string;
  link?: FaqLink;
};

export const FAQS: Faq[] = [
  {
    id: "faq-code",
    question: "Do I need to know how to code?",
    answer:
      "Nope. Zero. Zilch. If you can write an email, you can learn this. We teach you how to direct AI to write the code for you. You're the architect, AI is the builder. You don't need to know how to lay bricks to design a house.",
    keywords: "do i need to know how to code beginner email architect builder bricks",
  },
  {
    id: "faq-build",
    question: "What can I actually build with this?",
    answer:
      "Real stuff. SaaS apps, business tools, client portals, AI-powered products, booking systems, e-commerce sites. The same things companies pay developers six figures to build. The only limit is your imagination (and maybe your Wi-Fi)",
    keywords: "what can i build saas business tools client portals ai products booking e-commerce",
  },
  {
    id: "faq-security",
    question: "Why does a beginner course keep talking about security?",
    answer:
      "Because AI writes code that works and code that is safe, and it does not reliably know the difference. The fastest way to lose a weekend project is to ship it with your API keys in the front end or your database wide open. We cover the fun parts too, but we are not going to teach you to build something and then let you put it on the internet unprotected.",
    keywords: "why security beginner course keys front end database wide open internet safe",
  },
  {
    id: "faq-free",
    question: "Is this actually free? What's the catch?",
    answer:
      "Every module and every lesson is free, and it stays that way. No lesson will ever move behind a paywall. We are also building a few optional paid extras for people who ship professionally, starting with a security toolkit: a deliberately broken demo app, the prompts we use to audit it, and videos of us finding and fixing each flaw. They sit alongside the course, not inside it, so you can finish the whole curriculum without paying a thing. Donations to keep the servers running are welcome too, with zero pressure. It's called the Self-Audit Kit, and you can join the waitlist ",
    keywords: "is this free catch paywall paid extras self audit kit donations waitlist",
    link: { text: "here", href: "/#newsletter-form" },
  },
  {
    id: "faq-tools",
    question: "Which AI coding tools do you cover?",
    answer:
      "Cursor, Claude Code, Codex, Lovable, Replit, Base44, Windsurf and Bolt. The tools change fast, so we focus on the principles that work with any of them.",
    keywords: "which ai coding tools cursor claude code codex lovable replit base44 windsurf bolt",
  },
  {
    id: "faq-stuck",
    question: "What if I get stuck?",
    answer:
      "Everything is written to be followed in order, from zero. Re-read the lesson, copy the prompt, and ask in the community if you need a hand. You're not on your own.",
    keywords: "what if i get stuck community re-read lesson copy prompt help",
  },
];
