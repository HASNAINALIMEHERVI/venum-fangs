import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const PrivacyPolicy = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="support-page privacy-page" style={{
      maxWidth: '800px',
      margin: '0 auto',
      padding: '2.5rem 1.25rem 4rem',
      fontFamily: 'var(--font-sans)',
      color: 'var(--text-secondary)'
    }}>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '2.5rem' }}>
        <Link to="/" style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Home</Link>
        <ChevronRight size={12} color="var(--text-muted)" />
        <span style={{ fontSize: '0.65rem', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Privacy Policy</span>
      </div>

      <h1 style={{
        fontFamily: '"Didot", "Bodoni MT", "Georgia", serif',
        fontSize: '2rem',
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: '2rem',
        color: 'var(--text-primary)',
        borderBottom: '2px solid var(--border-color)',
        paddingBottom: '1rem'
      }}>
        Privacy Policy
      </h1>

      <p style={{ lineHeight: '1.7', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        <strong>Last updated: 1 December 2026.</strong>
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', lineHeight: '1.7', fontSize: '0.9rem' }}>
        <p>
          <strong>BLACK LOOM</strong> (wearblackloom.com) is an independent streetwear store based in Pakistan.
          This policy explains what information we collect when you browse or buy from us, why we keep it,
          who else handles it, and how you can ask us about it.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Information We Collect</h2>
        <p>
          When you place an order, we collect the details needed to fulfil it: your name, phone number,
          delivery address, the items you ordered, the order total, and the payment method you chose
          (cash on delivery or Easypaisa). If you create an account or sign in, we also collect your email
          address and the account details you provide. If you contact us, we receive whatever you send us —
          for example your name, email address, phone number, and the contents of your message.
        </p>
        <p>
          If you pay by Easypaisa, we ask you to send a screenshot of your payment receipt, usually by
          WhatsApp. That screenshot is used only to verify your payment against your order.
          We do not ask for, and do not store, your Easypaisa PIN, password, or full bank account details.
        </p>
        <p>
          We also collect basic technical information when you use the site, such as your IP address,
          browser type, device information, and the pages you visit. This is used for security, to keep the
          site working, and to understand how the store is used.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>How We Use Your Information</h2>
        <p>We use the information we collect to:</p>
        <ul style={{ paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <li>Process, pack, and deliver your orders, and confirm them by phone or message</li>
          <li>Send order confirmations and dispatch updates by email</li>
          <li>Verify Easypaisa payments from the receipt screenshots you send us</li>
          <li>Arrange delivery and tracking with our courier</li>
          <li>Answer your questions and handle returns and exchanges</li>
          <li>Operate and secure the website, and detect and prevent fraud</li>
          <li>Understand how the store is used and improve it</li>
        </ul>
        <p>
          We do not sell your personal information to anyone.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Who Else Handles Your Information</h2>
        <p>
          We use the following services to run the store. Each of them handles some of your information
          for the purpose stated, and under its own privacy policy:
        </p>
        <ul style={{ paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <li><strong>Firebase (Google) — Auth and Firestore:</strong> stores your account details and order records, and runs sign-in.</li>
          <li><strong>Resend:</strong> sends our order confirmation and dispatch emails to you.</li>
          <li><strong>Leopards Courier:</strong> receives your name, phone number, and delivery address to deliver your order, and provides tracking.</li>
          <li><strong>Easypaisa:</strong> processes prepaid payments. We only see the payment receipt screenshot you send us; we do not handle your Easypaisa account credentials.</li>
          <li><strong>WhatsApp:</strong> used when you contact us or send a payment receipt screenshot, and for order confirmations.</li>
          <li><strong>Meta Pixel, TikTok Pixel, and Google Tag Manager / Google Analytics:</strong> measure visits, ad performance, and how the site is used. They may collect identifiers such as your IP address, device and browser information, and browsing behaviour on this site.</li>
        </ul>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>What Order Data We Keep and Why</h2>
        <p>
          We keep your order records — name, phone number, delivery address, items ordered, order total,
          payment method, and order status — so we can deliver your order, handle returns, exchanges, and
          complaints about it, and keep our business accounts in order. Payment receipt screenshots are
          kept with the order they verify. We keep order records for as long as they are needed for these
          purposes, including tax and accounting record-keeping, and delete or anonymise them when they are
          no longer needed.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Cookies and Tracking</h2>
        <p>
          We use cookies and similar technologies for things the site needs to work — for example, keeping
          you signed in and remembering your shopping bag — and for analytics and advertising measurement
          through Meta Pixel, TikTok Pixel, and Google Tag Manager / Google Analytics, as described above.
          These tools may set their own cookies. You can block or delete cookies in your browser settings,
          but some parts of the site, such as signing in and checkout, may not work properly without them.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Data Retention</h2>
        <p>
          We keep your information only for as long as it is needed for the purposes in this policy.
          Account details are kept while your account is active. Order records are kept while needed to
          fulfil the order, handle after-sales questions, and meet tax and accounting obligations. If you
          ask us to delete your account, we will delete your account details; order records needed for
          tax, accounting, or unresolved disputes may be kept until those obligations end.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your Choices</h2>
        <p>
          You can ask us what personal information we hold about you, ask us to correct it, or ask us to
          delete your account and the information we no longer need to keep. You can also opt out of
          marketing messages from us at any time. To make any of these requests, contact us using the
          details below and include the email address or phone number you used with us so we can find
          your records.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pakistan Law</h2>
        <p>
          Black Loom operates in Pakistan. Pakistan does not yet have a comprehensive data protection law
          in force, so this policy sets out the practices we follow voluntarily. Where Pakistani law
          applies to our handling of your information — including the Prevention of Electronic Crimes Act,
          2016, and our tax and record-keeping obligations — we comply with it. If you are outside
          Pakistan, note that your information is processed in Pakistan and may be handled by service
          providers in other countries as described above.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Changes to This Policy</h2>
        <p>
          We may update this policy from time to time, for example when we add a payment method or a new
          service that handles your information. The date at the top of this page shows when it was last
          updated, and the current version always applies to your use of the store.
        </p>

        <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginTop: '1rem', marginBottom: '0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contact Us</h2>
        <p>
          If you have any questions about this policy, or want to make a request about your personal
          information, contact us at:
        </p>
        <ul style={{ paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', listStyleType: 'none', padding: 0 }}>
          <li><strong>Email:</strong> support@wearblackloom.com</li>
          <li><strong>WhatsApp:</strong> 03709539945</li>
        </ul>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
