import { Noon, NoonDot } from "@/components/site/Brand";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Send, Mail, CheckCircle2, Loader2 } from "lucide-react";
import { ContactIcon } from "@/components/site/icons";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/lib/site-settings";
import { motion, AnimatePresence } from "framer-motion";
import { FadeIn } from "@/components/ui/fade-in";
import { useSpamGuard, HONEYPOT_INPUT_PROPS } from "@/lib/spam-guard";
import { trackSiteEvent } from "@/components/site/AnalyticsTracker";

const contactSchema = z.object({
  name: z.string().trim().min(2, "اسمك قصير جداً").max(100),
  phone: z.string().trim().max(30).regex(/^[0-9\+\-\s\(\)]*$/, "الرجاء إدخال أرقام فقط").optional().or(z.literal("")),
  subject: z.string().trim().min(3, "العنوان قصير جداً").max(200),
  message: z.string().trim().min(10, "الرسالة قصيرة جداً").max(2000),
  message_type: z.enum(["general", "support", "partnership", "media"]),
});

const messageTypes = [
  { value: "general", label: "استفسار عام" },
  { value: "support", label: "دعم البرنامج" },
  { value: "partnership", label: "شراكة أو تعاون" },
  { value: "media", label: "الصحافة والإعلام" },
] as const;

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "تواصل معنا · ناس إربد" },
      { name: "description", content: "للتواصل مع فريق «ناس إربد» بشأن الحلقات أو التعاون أو دعم البرنامج." },
      { property: "og:title", content: "تواصل معنا · ناس إربد" },
      { property: "og:url", content: "https://nas-irbid.com/contact" },
    ],
    links: [{ rel: "canonical", href: "https://nas-irbid.com/contact" }],
  }),
});

function ContactPage() {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [messageType, setMessageType] = useState<string>("general");
  const { data: settings } = useSiteSettings();
  const email = settings?.contact_email ?? "hello@nas-irbid.com";
  const spam = useSpamGuard();

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    if (spam.isSpam(form)) { setSubmitted(true); return; }
    const fd = new FormData(form);
    const parsed = contactSchema.safeParse({
      name: String(fd.get("name") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      subject: String(fd.get("subject") ?? ""),
      message: String(fd.get("message") ?? ""),
      message_type: messageType,
    });
    
    setErrors({});
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        if (issue.path[0]) fieldErrors[issue.path[0].toString()] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    const lastSubmit = localStorage.getItem("lastContactSubmit");
    if (lastSubmit && Date.now() - parseInt(lastSubmit) < 60000) {
      toast.error("يرجى الانتظار", { description: "يمكنك إرسال رسالة أخرى بعد دقيقة." });
      return;
    }

    setSubmitting(true);
    const d = parsed.data;
    const { error } = await supabase.from("contact_messages").insert({
      name: d.name,
      phone: d.phone || null,
      email: null,
      subject: d.subject,
      message: d.message,
      message_type: d.message_type,
      handled: false,
    });
    setSubmitting(false);

    if (error) {
      toast.error("تعذّر الإرسال", { description: error.message });
      return;
    }
    localStorage.setItem("lastContactSubmit", Date.now().toString());
    setSubmitted(true);
    trackSiteEvent("form_submitted", "/contact", { form: "contact", type: d.message_type });
  };

  return (
    <div className="container mx-auto px-6 py-20">
      <div className="max-w-3xl mx-auto">
        <FadeIn lead className="text-center mb-12">
          <Noon className="mx-auto mb-6 w-16 md:w-20"><NoonDot><Mail className="h-1/2 w-1/2" /></NoonDot></Noon>
          <h1 className="font-display text-5xl md:text-6xl mb-5 text-foreground">
            تواصل <span className="text-gradient-gold">معنا</span>
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            تصل رسالتك مباشرة إلى فريق «ناس إربد».
            يسعدنا أن نقرأ سؤالك أو اقتراحك، أو كلمة تودّ أن تقولها.
          </p>
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-2 mt-4 text-sm text-primary hover:underline font-semibold"
          >
            <ContactIcon size={17} />
            {email}
          </a>
        </FadeIn>

        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="bg-card border border-primary/30 rounded-3xl p-12 text-center shadow-deep"
            >
              <div className="inline-flex w-20 h-20 rounded-full bg-primary/10 border-2 border-primary/30 items-center justify-center mb-6">
                <CheckCircle2 size={40} className="text-primary" />
              </div>
              <h2 className="font-display text-4xl text-foreground mb-4">وصلتنا رسالتك</h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                شكراً لتواصلك مع فريق «ناس إربد». سنردّ عليك في أقرب وقت ممكن.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full border-2 border-primary/40 text-foreground font-bold hover:bg-primary/10 transition"
              >
                أرسل رسالة أخرى
              </button>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={onSubmit}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-card border border-border/60 rounded-2xl p-8 md:p-10 shadow-deep space-y-6"
            >
              <fieldset disabled={submitting} className="space-y-6 disabled:opacity-70 transition-opacity">
              {/* Message type */}
              <div>
                <span className="block text-sm font-semibold text-foreground mb-3">موضوع التواصل</span>
                <div className="flex flex-wrap gap-2" role="group">
                  {messageTypes.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setMessageType(t.value)}
                      className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all ${
                        messageType === t.value
                          ? "bg-primary text-primary-foreground border-primary shadow-glow"
                          : "bg-background border-border/60 text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <Field label="اسمك *" name="name" placeholder="أبو علي" error={errors.name} required />
                <Field label="رقمك على واتساب (اختياري)" name="phone" placeholder="07XXXXXXXX" error={errors.phone} type="tel" />
              </div>

              <Field label="عنوان الرسالة *" name="subject" placeholder="مثال: اقتراح تعاون" error={errors.subject} required />

              <TextArea
                label="رسالتك *"
                name="message"
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                placeholder="اكتب رسالتك هنا…"
                error={errors.message}
              />

              <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
                <label>Website<input {...HONEYPOT_INPUT_PROPS} /></label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gradient-warm text-primary-foreground font-bold shadow-glow hover:opacity-90 transition disabled:opacity-60 text-base"
              >
                {submitting ? (
                  <><Loader2 size={18} className="animate-spin" /> جارٍ الإرسال…</>
                ) : (
                  <><Send size={18} /> أرسل رسالتك</>
                )}
              </button>
              </fieldset>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Field({ label, error, ...props }: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-foreground mb-2">{label}</span>
      <input
        {...props}
        className={`w-full px-4 py-3 rounded-lg bg-input border ${error ? "border-destructive focus:border-destructive focus:ring-destructive/20" : "border-border focus:border-primary focus:ring-primary/20"} text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 transition text-base`}
      />
      {error && <p className="mt-1.5 text-xs font-bold text-destructive">{error}</p>}
    </label>
  );
}

function TextArea({ label, error, ...props }: { label: string; error?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const [len, setLen] = useState(0);
  return (
    <label className="block">
      <div className="flex items-center justify-between mb-2">
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        {props.maxLength && (
          <span className={`text-xs font-medium ${len > props.maxLength * 0.9 ? "text-destructive" : "text-muted-foreground"}`}>
            {len} / {props.maxLength}
          </span>
        )}
      </div>
      <textarea
        {...props}
        onChange={(e) => {
          setLen(e.target.value.length);
          props.onChange?.(e);
        }}
        className={`w-full px-4 py-3 rounded-lg bg-input border ${error ? "border-destructive focus:border-destructive focus:ring-destructive/20" : "border-border focus:border-primary focus:ring-primary/20"} text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 transition resize-none text-base`}
      />
      {error && <p className="mt-1.5 text-xs font-bold text-destructive">{error}</p>}
    </label>
  );
}
