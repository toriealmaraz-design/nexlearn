import type { Metadata } from "next";
import FaqPage from "@/components/faq-page";

export const metadata: Metadata = {
  title: "FAQ — TheLazyDeveloper on NexLearn",
  description: "Answers about the free curriculum, AI coding tools, security, and getting unstuck.",
};

export default function Page() {
  return <FaqPage />;
}
