import { FormEvent, useState } from "react";
import { ArrowRight, Check, Mic2, Sparkles } from "lucide-react";
import { trackConversion } from "@/lib/analytics";

export default function Studio() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem("contact") as HTMLInputElement | null;
    trackConversion("studio_interest", { capture_method: input?.value.includes("@") ? "email" : "whatsapp" });
    setSubmitted(true);
    form.reset();
  };

  return (
    <main className="site-shell studio-page">
      <nav className="nav container"><a className="wordmark" href="/"><span>AH</span> أحمد حرب</a><a className="back-link" href="/">العودة للموقع <ArrowRight size={16} /></a></nav>
      <section className="studio-hero container"><p className="eyebrow"><Sparkles size={14} /> مساحة مجانية</p><h1>صوتك يستحق<br /><em>مساحة.</em></h1><p>جرّب الاستوديو المجاني: اترك بريدك أو رقم WhatsApp وسنرسل لك التفاصيل عند فتح التسجيل.</p><form className="studio-form" onSubmit={handleSubmit}><label><span>البريد الإلكتروني أو WhatsApp</span><input name="contact" required placeholder="example@email.com" /></label><button className="primary-cta" type="submit"><span>{submitted ? "تم تسجيل اهتمامك" : "أخبرني عند الإطلاق"}</span>{submitted ? <Check size={18} /> : <ArrowRight size={18} />}</button></form><p className="form-note"><Check size={14} /> {submitted ? "وصلنا اهتمامك. سنحتفظ به لهذه الجلسة." : "لا رسائل مزعجة. فقط تفاصيل الاستوديو."}</p></section>
      <section className="studio-note container"><div className="studio-icon"><Mic2 size={28} /></div><div><p className="eyebrow">لماذا الاستوديو؟</p><h2>أداة جذب بسيطة،<br />تبدأ من الشغف.</h2><p>هذه الصفحة مستقلة عن الموقع الفني الأساسي حتى تظل تجربة الاستماع واضحة، مع طريقة خفيفة للتعبير عن الاهتمام.</p></div></section>
    </main>
  );
}
