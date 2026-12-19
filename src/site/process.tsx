import { SEED } from "@/cms/types";

/**
 * "Our Process" under the contact form (both designs): the wedding steps from The Tplum Signature, by title. With no
 * booking form, the contact form is how couples start, so they see what happens after they press Submit.
 */
export function ProcessList({ className = "", headingClass = "" }: { className?: string; headingClass?: string }) {
  const p = SEED["the-tplum-signature"].process;
  const steps = p.steps.map((s) => s.title.replace(/^\d+\.\s*/, ""));
  return (
    <div className={`process-list ${className}`}>
      <h2 className={headingClass}>{p.heading}</h2>
      <ol>
        {steps.map((t, i) => (
          <li key={t}><span className="process-list__n" aria-hidden="true">{i + 1}</span><span>{t}</span></li>
        ))}
      </ol>
      <a className="process-list__more" href="/the-tplum-signature/">See each step in The Tplum Signature</a>
    </div>
  );
}
