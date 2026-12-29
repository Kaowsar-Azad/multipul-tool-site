import { CheckCircle2, ChevronDown } from "lucide-react";
import { SITE_NAME, SITE_URL } from "@/config/site";
import { JsonLd } from "@/components/seo/JsonLd";

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface ToolStepItem {
  title: string;
  description: string;
}

interface ToolSeoSectionProps {
  toolName: string;
  toolPath: string;
  toolDescription: string;
  steps: readonly ToolStepItem[];
  highlights: readonly string[];
  faqs: readonly ToolFaqItem[];
}

export function ToolSeoSection({
  toolName,
  toolPath,
  toolDescription,
  steps,
  highlights,
  faqs,
}: ToolSeoSectionProps) {
  const canonicalUrl = `${SITE_URL}${toolPath}`;

  const schemaData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `${toolName} — ${SITE_NAME}`,
        url: canonicalUrl,
        description: toolDescription,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any (Web Browser)",
        browserRequirements:
          "Requires modern HTML5 browser (Chrome or Edge recommended for speech recognition)",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: highlights,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: toolName,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <section
      aria-label={`Guide and FAQ for ${toolName}`}
      className="mx-auto mt-16 max-w-6xl space-y-12 border-t border-border pt-12"
    >
      <JsonLd data={schemaData} />

      {/* 3-Step Workflow */}
      <div>
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            Workflow
          </p>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            How {toolName} works
          </h2>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step.title} className="studio-card rounded-2xl p-5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft font-mono text-xs font-bold text-accent">
                0{index + 1}
              </span>
              <h3 className="mt-3.5 text-[15px] font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-foreground-muted">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Highlights + FAQ Side-by-Side on Desktop */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="studio-card rounded-2xl p-6 lg:col-span-5">
          <h2 className="text-base font-bold tracking-tight text-foreground">
            Privacy &amp; Architecture
          </h2>
          <ul className="mt-4 space-y-3">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13px] leading-relaxed text-foreground-secondary"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          <h2 className="mb-3 text-base font-bold tracking-tight text-foreground">
            Frequently Asked Questions
          </h2>
          <div className="studio-card divide-y divide-border overflow-hidden rounded-2xl">
            {faqs.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="flex min-h-[52px] list-none items-center justify-between gap-4 px-5 py-3.5 text-left text-sm font-semibold text-foreground transition-colors hover:bg-surface-subtle/70">
                  <span>{faq.question}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-foreground-muted transition-transform duration-150 group-open:rotate-180"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-5 pb-4 text-[13px] leading-relaxed text-foreground-muted">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
