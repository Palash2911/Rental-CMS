"use client";

import { useMutation } from "@tanstack/react-query";
import { useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { SlideButton } from "@/components/marketing/slide-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitContactMessageMutation } from "@/components/marketing/contact/submit-contact-message";
import { execute, GraphQLRequestError } from "@/lib/graphql/client";
import type { ContactTopic, SubmitContactMessageInput } from "@/lib/graphql/generated/graphql";
import { cn } from "@/lib/utils";

const TOPICS: readonly { value: ContactTopic; label: string }[] = [
  { value: "ENTERPRISE", label: "Enterprise plan" },
  { value: "ACCOUNT_HELP", label: "Help with my account" },
  { value: "BILLING", label: "Billing" },
  { value: "OTHER", label: "Something else" },
];

// The API's limits (apps/backend/src/graphql/contact/schemasContact.js).
const MAX = { name: 100, business: 100, email: 254, message: 5000 } as const;

type FieldName = "name" | "business" | "email" | "topic" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: readonly FieldName[] = ["name", "business", "email", "topic", "message"];
const GENERIC_ERROR = "Your message could not be sent. Please try again.";

/** Staggered blur-to-clear entrance: 700ms, 80ms apart, off under reduced motion. */
function entrance(step: number): { className: string; style: CSSProperties } {
  return { className: "animate-enter motion-reduce:animate-none", style: { animationDelay: `${step * 80}ms` } };
}

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);

  if (sent) {
    return (
      <div className="flex flex-col items-start gap-3 py-6" role="status">
        <h2 ref={sentHeadingRef} tabIndex={-1} className="heading text-2xl text-ink outline-none">
          Message sent
        </h2>
        <p className="text-ink-muted">Thanks. We will reply to the email you gave us.</p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-3 inline-flex min-h-11 items-center rounded-full border border-ink/20 px-5 font-medium text-ink transition-colors hover:border-accent hover:text-accent"
        >
          Send another message
        </button>
      </div>
    );
  }

  return <MessageForm onSent={() => {
    setSent(true);
    requestAnimationFrame(() => sentHeadingRef.current?.focus());
  }} />;
}

function MessageForm({ onSent }: { onSent: () => void }) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [topic, setTopic] = useState<ContactTopic | "">("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: SubmitContactMessageInput) => execute(SubmitContactMessageMutation, { input }),
    onSuccess: onSent,
    onError: (error) => {
      const { fields, message } = describeError(error);
      setFieldErrors(fields);
      setFormError(message);
      focusFirstInvalid(formRef.current, fields);
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");

    const missing: FieldErrors = {};
    if (!text("name").trim()) missing.name = "Enter your name.";
    if (!text("email").trim()) missing.email = "Enter your email address.";
    if (!topic) missing.topic = "Choose a topic.";
    if (!text("message").trim()) missing.message = "Enter a message.";

    if (Object.keys(missing).length > 0 || !topic) {
      setFieldErrors(missing);
      setFormError(null);
      focusFirstInvalid(formRef.current, missing);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    const business = text("business").trim();
    mutation.mutate({
      name: text("name"),
      email: text("email"),
      business: business === "" ? null : business,
      topic,
      message: text("message"),
      website: text("website") || null,
    });
  };

  const sending = mutation.isPending;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-describedby={formError ? `${formId}-error` : undefined}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${formId}-name`} label="Full name" error={fieldErrors.name} step={0}>
          <Input
            id={`${formId}-name`}
            name="name"
            autoComplete="name"
            required
            maxLength={MAX.name}
            placeholder="Morgan Lee"
            {...invalidProps(`${formId}-name`, fieldErrors.name)}
          />
        </Field>
        <Field id={`${formId}-business`} label="Business (optional)" error={fieldErrors.business} step={1}>
          <Input
            id={`${formId}-business`}
            name="business"
            autoComplete="organization"
            maxLength={MAX.business}
            placeholder="Your agency"
            {...invalidProps(`${formId}-business`, fieldErrors.business)}
          />
        </Field>
        <Field id={`${formId}-email`} label="Email address" error={fieldErrors.email} step={2}>
          <Input
            id={`${formId}-email`}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={MAX.email}
            placeholder="you@example.com"
            {...invalidProps(`${formId}-email`, fieldErrors.email)}
          />
        </Field>
        <Field id={`${formId}-topic`} label="Topic" error={fieldErrors.topic} step={3}>
          <Select value={topic} onValueChange={(value) => setTopic(value as ContactTopic)} required>
            <SelectTrigger
              id={`${formId}-topic`}
              data-field="topic"
              className="w-full"
              {...invalidProps(`${formId}-topic`, fieldErrors.topic)}
            >
              <SelectValue placeholder="Choose a topic" />
            </SelectTrigger>
            <SelectContent position="popper">
              {TOPICS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id={`${formId}-message`} label="Message" error={fieldErrors.message} step={4} className="sm:col-span-2">
          <Textarea
            id={`${formId}-message`}
            name="message"
            required
            maxLength={MAX.message}
            placeholder="How can we help?"
            {...invalidProps(`${formId}-message`, fieldErrors.message)}
          />
        </Field>
      </div>

      {/* Honeypot: hidden from people and assistive technology; bots that fill it are ignored. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor={`${formId}-website`}>Website</label>
        <input id={`${formId}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div
        className={cn("mt-7 flex flex-col items-start gap-4", entrance(5).className)}
        style={entrance(5).style}
      >
        {formError ? (
          <p id={`${formId}-error`} role="alert" className="rounded-12 bg-danger-soft px-4 py-3 text-sm text-danger">
            {formError}
          </p>
        ) : null}
        <SlideButton type="submit" disabled={sending} aria-busy={sending}>
          {sending ? "Sending…" : "Send message"}
        </SlideButton>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  step,
  className,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  step: number;
  className?: string;
  children: ReactNode;
}) {
  const motion = entrance(step);
  return (
    <div className={cn("flex flex-col gap-2", motion.className, className)} style={motion.style}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function invalidProps(id: string, error: string | undefined) {
  return error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};
}

// The API reports field errors by input path ("input.email"); map them onto the form's fields.
function describeError(error: Error): { fields: FieldErrors; message: string | null } {
  if (!(error instanceof GraphQLRequestError)) {
    return { fields: {}, message: GENERIC_ERROR };
  }

  if (error.code === "TOO_MANY_REQUESTS") {
    const seconds = error.retryAfterSeconds;
    return {
      fields: {},
      message: seconds ? `Too many messages. Try again in ${seconds} seconds.` : "Too many messages. Try again later.",
    };
  }

  if (error.code === "BAD_USER_INPUT" && error.fieldErrors.length > 0) {
    const fields: FieldErrors = {};
    let unmapped = false;
    for (const { path, message } of error.fieldErrors) {
      const name = path.replace(/^input\./, "") as FieldName;
      if (FIELD_ORDER.includes(name) && !fields[name]) fields[name] = message;
      else if (!FIELD_ORDER.includes(name)) unmapped = true;
    }
    return { fields, message: unmapped ? GENERIC_ERROR : null };
  }

  return { fields: {}, message: GENERIC_ERROR };
}

function focusFirstInvalid(form: HTMLFormElement | null, fields: FieldErrors) {
  const first = FIELD_ORDER.find((name) => fields[name]);
  if (!form || !first) return;
  const target = form.querySelector<HTMLElement>(first === "topic" ? '[data-field="topic"]' : `[name="${first}"]`);
  target?.focus();
}
