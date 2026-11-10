import React from "react";
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import * as s from "./invest-styles";

type Stage = "verified" | "active" | "rejected";

interface Props {
  name?: string;
  plan?: string;
  stage?: Stage;
  amount?: string;
  reference?: string;
  note?: string;
  requestId?: string;
  url?: string;
}

const copy: Record<Stage, { title: string; body: string; fa: string; faBody: string }> = {
  verified: {
    title: "Your deposit has been confirmed",
    body: "We confirmed receipt of your deposit. Your plan will be activated after the investment is actually executed; we will email you again then.",
    fa: "واریز شما تأیید شد",
    faBody: "وصول وجه شما تأیید شد. پلن پس از اجرای واقعی سرمایه‌گذاری فعال می‌شود و دوباره به شما اطلاع می‌دهیم.",
  },
  active: {
    title: "Your investment plan is active",
    body: "Your deposit was confirmed and the investment has been executed. Your plan is now active.",
    fa: "پلن سرمایه‌گذاری شما فعال شد",
    faBody: "وصول وجه تأیید و سرمایه‌گذاری اجرا شد؛ پلن شما اکنون فعال است.",
  },
  rejected: {
    title: "Your investment request was not approved",
    body: "We could not approve this request. If you already sent funds, please contact support with your reference so we can resolve it.",
    fa: "درخواست سرمایه‌گذاری شما تأیید نشد",
    faBody: "این درخواست تأیید نشد. اگر وجهی واریز کرده‌اید، با شمارهٔ پیگیری با پشتیبانی تماس بگیرید.",
  },
};

const Email = ({ name, plan, stage = "verified", amount, reference, note, requestId, url }: Props) => {
  const c = copy[stage] ?? copy.verified;
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{c.title}</Preview>
      <Body style={s.main}>
        <Container style={s.container}>
          <Section style={s.band}><Text style={s.brand}>NileEcosystem.com</Text></Section>
          <Heading style={s.h1}>{c.title}</Heading>
          <Text style={s.text}>{name ? `Hi ${name},` : "Hi,"}</Text>
          <Text style={s.text}>{c.body}</Text>
          <Section style={s.box}>
            {plan && <Text style={s.row}>Plan: {plan}</Text>}
            {amount && <Text style={s.row}>Confirmed amount: {amount}</Text>}
            {reference && <Text style={s.row}>Reference: {reference}</Text>}
            {requestId && <Text style={s.row}>Request: {requestId}</Text>}
            {note && <Text style={s.row}>Note: {note}</Text>}
          </Section>
          {url && <Button href={url} style={s.button}>View your request</Button>}
          <Hr />
          <Section style={s.rtl}>
            <Heading style={s.h1}>{c.fa}</Heading>
            <Text style={s.text}>{c.faBody}</Text>
          </Section>
          <Text style={s.muted}>Crypto and DeFi investments carry risk, including loss of principal. Rates are variable.</Text>
        </Container>
      </Body>
    </Html>
  );
};

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `${(copy[d['stage'] as Stage] ?? copy.verified).title} | NileEcosystem.com`,
  displayName: "Investment payment update",
  previewData: { name: "Sara", plan: "USDT Flexible Staking", stage: "active", amount: "500 USDT", reference: "OKX-EXEC-123", requestId: "8f2c1a0b", url: "https://nileecosystem.com/invest" },
} satisfies TemplateEntry;
