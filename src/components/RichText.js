import { PortableText } from "next-sanity";
import Image from "next/image";
import { urlFor } from "@/sanity/image";
import { ContactForm } from "./ContactForm";
import { SmartLink } from "./SmartLink";

// Renders Sanity text with the Figma text styles:
// Heading 2 = big bold uppercase, Heading 3 = large lead text, Normal = body.
const components = {
  marks: {
    underline: ({ children }) => <span className="underline underline-offset-2">{children}</span>,
    link: ({ value, children }) => (
      <SmartLink href={value?.href} newTab={value?.newTab || undefined} className="underline underline-offset-2">
        {children}
      </SmartLink>
    ),
  },
  block: {
    normal: ({ children }) => <p>{children}</p>,
    h2: ({ children }) => <h2 className="type-display">{children}</h2>,
    h3: ({ children }) => <h3 className="type-lead">{children}</h3>,
    h4: ({ children }) => <h4 className="type-title">{children}</h4>,
    blockquote: ({ children }) => <blockquote className="type-lead border-l-2 pl-4">{children}</blockquote>,
  },
  list: {
    bullet: ({ children }) => <ul className="list-disc pl-6">{children}</ul>,
    number: ({ children }) => <ol className="list-decimal pl-6">{children}</ol>,
  },
  types: {
    image: ({ value }) =>
      value?.asset ? (
        <figure className="flex flex-col gap-2">
          <Image
            src={urlFor(value).width(1200).url()}
            alt={value.alt || ""}
            width={1200}
            height={800}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="h-auto w-full"
          />
          {value.caption && <figcaption className="type-small">{value.caption}</figcaption>}
        </figure>
      ) : null,
    formEmbed: ({ value }) => (value?.form ? <ContactForm form={value.form} /> : null),
  },
};

export function RichText({ value, className = "type-body flex flex-col gap-4" }) {
  if (!value?.length) return null;
  return (
    <div className={className}>
      <PortableText value={value} components={components} />
    </div>
  );
}
