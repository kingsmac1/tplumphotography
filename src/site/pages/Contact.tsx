import type { ContactContent, SiteContent } from "@/cms/types";
import { Reveal, Rich } from "../ui";
import { ProcessList } from "../process";
import { IconMailBulk, IconPhoneAlt } from "../icons";
import ContactForm from "../ContactForm";
import { PageHero } from "./Portfolio";

export function ContactDetails({ site }: { site: SiteContent }) {
  return (
    <div className="items">
      <a className="icon-box" href={`mailto:${site.contact.email}`}><IconMailBulk /><span className="email">{site.contact.email}</span></a>
      <a className="icon-box" href={`tel:${site.contact.phone.replace(/[^+\d]/g, "")}`}><IconPhoneAlt /><span>{site.contact.phone}</span></a>
    </div>
  );
}

/**
 * The contact form section, in the layout of the former wedding booking form (both designs): on the left a large
 * heading, the notes as numbered steps and the email and phone; on the right the form.
 */
export function ContactBook({ c, site }: { c: ContactContent; site: SiteContent }) {
  const phone = site.contact.phone;
  return (
    <section className="cbook">
      <div className="cbook__in">
        <div className="cbook__intro">
          <Reveal as="h2" className="cbook__h">{c.intro.heading}</Reveal>
          <Reveal><Rich html={c.intro.body} className="cbook__steps" /></Reveal>
          <div className="cbook__reach">
            <a href={`mailto:${site.contact.email.toLowerCase()}`}>{site.contact.email.toLowerCase()}</a>
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{/^\+?1\d{10}$/.test(phone.replace(/[^+\d]/g, "")) ? phone.replace(/[^\d]/g, "").replace(/^1(\d{3})(\d{3})(\d{4})$/, "+1 $1 $2 $3") : phone}</a>
          </div>
        </div>
        <ContactForm form={c.form} />
      </div>
    </section>
  );
}

export default function Contact({ c, site }: { c: ContactContent; site: SiteContent }) {
  return (
    <>
      <PageHero heading={c.hero.heading} image={c.hero.image} className="hero-contact" />
      <ContactBook c={c} site={site} />
      <section className="cbook-process"><ProcessList className="process-list--classic" headingClass="h-fulgate" /></section>
    </>
  );
}
