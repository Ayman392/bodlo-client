"use client";

import { Mail, MapPin, MessageSquare, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }
    toast.success("Message received! The Bodlo support team will reply shortly.");
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-10">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Contact Support
        </span>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          Get in Touch with Bodlo
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Have a question about an order, seller approval, or marketplace
          policies? Reach out anytime.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <div className="rounded-xl border bg-card p-5 flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">Email Support</h2>
              <p className="text-sm text-muted-foreground">support@bodlo.app</p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5 flex items-start gap-3">
            <MessageSquare className="mt-0.5 h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">AI Shopping Help</h2>
              <p className="text-sm text-muted-foreground">
                Use the floating Bodlo Assistant button in the bottom-right
                corner for instant answers about listings and policies.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5 flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">Community HQ</h2>
              <p className="text-sm text-muted-foreground">
                Dhaka, Bangladesh — Serving verified community buyers &amp;
                sellers everywhere.
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border bg-card p-6 space-y-4 md:col-span-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="contact-name" className="text-sm font-medium">
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-email" className="text-sm font-medium">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-subject" className="text-sm font-medium">
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Order help, seller approval, feedback..."
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-message" className="text-sm font-medium">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can help..."
              className="w-full rounded-lg border bg-background p-3 text-sm"
            />
          </div>

          <Button type="submit" className="w-full sm:w-auto">
            <Send className="mr-2 h-4 w-4" />
            Send Message
          </Button>
        </form>
      </div>
    </div>
  );
}
