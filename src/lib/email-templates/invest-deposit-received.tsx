import React from "react";
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import * as s from "./invest-styles";

interface Props {
  name?: string;
  plan?: string;
  amount?: string;
  method?: string;
  reference?: string;
  requestId?: string;
  url?: string;
}

const Email = ({ name, plan, amount, method, reference, requestId, url }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>We received your investment deposit report — pending review</Preview>
    <Body style={s.main}>
      <Container style={s.container}>
        <Section style={s.band}><Text style={s.brand}>NileEcosystem.com</Text></Section>
        <Heading style={s.h1}>Deposit report received</Heading>
        <Text style={s.text}>{name ? `Hi ${name},` : "Hi,"}</Text>
        <Text style={s.text}>
          We received your deposit report for your investment request. Our team will check the receipt manually.
          Reporting a transaction does not mean the funds are confirmed, and the plan is not active yet.
        </Text>
        <Section style={s.box}>
          {plan && <Text style={s.row}>Plan: {plan}</Text>}
          {amount && <Text style={s.row}>Reported amount: {amount}</Text>}
          {method && <Text style={s.row}>Payment method: {method}</Text>}
          {reference && <Text style={s.row}>Reference / TX: {reference}</Text>}
          {requestId && <Text style={s.row}>Request: {requestId}</Text>}
        </Section>
        {url && <Button href={url} style={s.button}>Track your request</Button>}
        <Hr />
        <Section style={s.rtl}>
          <Heading style={s.h1}>اعلام واریز شما دریافت شد</Heading>
          <Text style={s.text}>
            اعلام واریز درخواست سرمایه‌گذاری شما ثبت شد و پس از بررسی دستی وصول وجه توسط تیم ما، نتیجه اعلام می‌شود.
            ثبت هش یا شماره پیگیری به معنی تأیید وصول نیست و پلن هنوز فعال نشده است.
          </Text>
        </Section>
        <Text style={s.muted}>Crypto and DeFi investments carry risk, including loss of principal. Rates are variable.</Text>
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: Email,
  subject: "Deposit report received — pending review | NileEcosystem.com",
  displayName: "Investment deposit received",
  previewData: { name: "Sara", plan: "USDT Flexible Staking", amount: "500 USDT", method: "USDT · TRC20", reference: "a1b2c3…", requestId: "8f2c1a0b", url: "https://nileecosystem.com/invest" },
} satisfies TemplateEntry;
