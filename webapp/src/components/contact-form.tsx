"use client";

import { useState } from "react";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "ready">("idle");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    inquiryType: "research",
    message: "",
  });

  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});

  const [touched, setTouched] = useState<{
    name?: boolean;
    email?: boolean;
    message?: boolean;
  }>({});

  const companyEmail = "thequantumveda42@gmail.com";

  const inquiryLabels: Record<string, string> = {
    research: "Research Collaboration",
    student: "Student Application",
    sponsorship: "Mission Sponsorship",
    media: "Media Inquiry",
    other: "General Inquiry",
  };

  const validateField = (field: "name" | "email" | "message", value: string): string | undefined => {
    if (field === "name") {
      if (!value.trim()) return "Full name is required";
      if (value.trim().length < 2) return "Name must be at least 2 characters";
    }
    if (field === "email") {
      if (!value.trim()) return "Email address is required";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value.trim())) return "Enter a valid email address (e.g. user@domain.com)";
    }
    if (field === "message") {
      if (!value.trim()) return "Message details are required";
      if (value.trim().length < 10) return "Message must be at least 10 characters";
    }
    return undefined;
  };

  const handleBlur = (field: "name" | "email" | "message") => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const error = validateField(field, formData[field]);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleChange = (field: "name" | "email" | "message", value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field] || errors[field]) {
      const error = validateField(field, value);
      setErrors((prev) => ({ ...prev, [field]: error }));
    }
  };

  const subject = `Inquiry: ${inquiryLabels[formData.inquiryType] || "General Inquiry"} - ${formData.name}`;

  const plaintextDraft = `INQUIRY: ${inquiryLabels[formData.inquiryType] || "General Inquiry"}

Sender Name: ${formData.name}
Sender Email: ${formData.email}
Inquiry Category: ${inquiryLabels[formData.inquiryType] || "General Inquiry"}
Timestamp: ${new Date().toISOString()}

----------------------------------------
MESSAGE CONTENT:

${formData.message}

----------------------------------------
Sent via The Quantum Veda Contact Form`;

  const mailtoUrl = `mailto:${companyEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plaintextDraft.replace(/\r?\n/g, '\r\n'))}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateField("name", formData.name);
    const emailErr = validateField("email", formData.email);
    const messageErr = validateField("message", formData.message);

    setTouched({ name: true, email: true, message: true });
    setErrors({ name: nameErr, email: emailErr, message: messageErr });

    if (nameErr || emailErr || messageErr) {
      return;
    }
    setStatus("ready");
  };

  if (status === "ready") {
    return (
      <div className="border border-white/10 p-8 bg-black text-center space-y-6 h-full flex flex-col justify-center items-center">
        <div className="space-y-2">
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-plasma-orange)]">
            Message Prepared
          </p>
          <h3 className="text-2xl font-bold uppercase text-white tracking-widest">
            Draft Ready
          </h3>
        </div>
        <p className="text-sm text-gray-400 font-mono max-w-sm leading-relaxed">
          Your inquiry draft is ready. Open your email client to send your message to <span className="text-white font-mono">{companyEmail}</span>.
        </p>

        <div className="pt-6 w-full max-w-sm space-y-4">
          <a
            href={mailtoUrl}
            className="group relative flex items-center justify-center w-full px-8 py-4 bg-white text-black font-semibold text-xs uppercase tracking-[0.2em] hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors duration-300 rounded-none border border-transparent hover:border-[var(--color-plasma-orange)] focus:outline-none"
          >
            <svg className="w-4 h-4 mr-2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            <span>Send Email</span>
          </a>

          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="text-xs text-white/50 hover:text-white transition-colors underline underline-offset-4 font-mono uppercase tracking-widest"
          >
            Edit Message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 border border-white/10 p-8 bg-black relative overflow-hidden group">
      
      {/* Name Field */}
      <div className="space-y-2 pt-2 relative">
        <div className="flex items-center justify-between">
          <label htmlFor="name" className="block text-xs uppercase tracking-widest text-[var(--color-plasma-orange)] font-mono">
            Name
          </label>
          <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Required</span>
        </div>
        <input
          type="text"
          id="name"
          required
          autoComplete="name"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
          value={formData.name}
          onBlur={() => handleBlur("name")}
          onChange={(e) => handleChange("name", e.target.value)}
          className={`w-full bg-transparent border-b py-2 text-white placeholder:text-gray-600 focus:outline-none transition-colors font-mono rounded-none ${
            errors.name ? "border-[var(--color-plasma-orange)]" : "border-white/20 focus:border-[var(--color-plasma-orange)]"
          }`}
          placeholder="ENTER FULL NAME"
        />
        {errors.name && (
          <div
            id="name-error"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 border border-[var(--color-plasma-orange)]/60 bg-black/95 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--color-plasma-orange)] rounded-none"
          >
            <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errors.name}</span>
          </div>
        )}
      </div>

      {/* Email Field */}
      <div className="space-y-2 relative">
        <div className="flex items-center justify-between">
          <label htmlFor="email" className="block text-xs uppercase tracking-widest text-[var(--color-plasma-orange)] font-mono">
            Email Address
          </label>
          <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Required</span>
        </div>
        <input
          type="email"
          id="email"
          required
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          value={formData.email}
          onBlur={() => handleBlur("email")}
          onChange={(e) => handleChange("email", e.target.value)}
          className={`w-full bg-transparent border-b py-2 text-white placeholder:text-gray-600 focus:outline-none transition-colors font-mono rounded-none ${
            errors.email ? "border-[var(--color-plasma-orange)]" : "border-white/20 focus:border-[var(--color-plasma-orange)]"
          }`}
          placeholder="ENTER EMAIL ADDRESS"
        />
        {errors.email && (
          <div
            id="email-error"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 border border-[var(--color-plasma-orange)]/60 bg-black/95 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--color-plasma-orange)] rounded-none"
          >
            <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errors.email}</span>
          </div>
        )}
      </div>
      
      {/* Inquiry Type Field */}
      <div className="space-y-2">
        <label htmlFor="inquiryType" className="block text-xs uppercase tracking-widest text-[var(--color-plasma-orange)] font-mono">
          Inquiry Type
        </label>
        <select
          id="inquiryType"
          value={formData.inquiryType}
          onChange={(e) => setFormData({ ...formData, inquiryType: e.target.value })}
          className="w-full bg-black border-b border-white/20 py-2 text-white focus:outline-none focus:border-[var(--color-plasma-orange)] transition-colors font-mono appearance-none rounded-none"
        >
          <option value="research">Research Collaboration</option>
          <option value="student">Student Application</option>
          <option value="sponsorship">Mission Sponsorship</option>
          <option value="media">Media Inquiry</option>
          <option value="other">General Inquiry</option>
        </select>
      </div>

      {/* Message Field */}
      <div className="space-y-2 relative">
        <div className="flex items-center justify-between">
          <label htmlFor="message" className="block text-xs uppercase tracking-widest text-[var(--color-plasma-orange)] font-mono">
            Message Details
          </label>
          <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Min 10 chars</span>
        </div>
        <textarea
          id="message"
          required
          rows={4}
          maxLength={1000}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? "message-error" : undefined}
          value={formData.message}
          onBlur={() => handleBlur("message")}
          onChange={(e) => handleChange("message", e.target.value)}
          className={`w-full bg-transparent border p-3 text-white placeholder:text-gray-600 focus:outline-none transition-colors font-mono resize-none rounded-none ${
            errors.message ? "border-[var(--color-plasma-orange)]" : "border-white/20 focus:border-[var(--color-plasma-orange)]"
          }`}
          placeholder="ENTER INQUIRY DETAILS..."
        ></textarea>
        {errors.message && (
          <div
            id="message-error"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 border border-[var(--color-plasma-orange)]/60 bg-black/95 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--color-plasma-orange)] rounded-none"
          >
            <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errors.message}</span>
          </div>
        )}
      </div>

      <button
        type="submit"
        className="w-full border border-white/20 bg-white/5 hover:bg-white hover:text-black transition-colors px-6 py-4 text-xs uppercase tracking-[0.2em] font-bold group-hover:border-white/40 rounded-none"
      >
        Send Message
      </button>
    </form>
  );
}
