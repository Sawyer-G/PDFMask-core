import { LinksFooter } from '@/components/editor/components/links-footer';
import { CONFIG } from '@/config';
import { generateMetadata } from '@/utils/metadata';
import Link from 'next/link';

export const metadata = generateMetadata();

export default function TermsAndConditions() {
  return (
    <>
      <div className="container max-w-4xl mx-auto py-8 px-4">
        <div className="space-y-8">
          {/* Main Header */}
          <h1 className="text-4xl font-bold">Terms &amp; Conditions</h1>
          <p className="font-medium">Last updated: February 7th, 2025</p>

          {/* Introduction */}
          <p>
            These Terms and Conditions ("Terms", "Terms and Conditions") govern your relationship
            with{' '}
            <Link href={CONFIG.site.url} className="text-primary hover:underline">
              {CONFIG.site.url}
            </Link>{' '}
            (the "Service") operated by MagicRedact ("us", "we", or "our").
          </p>
          <p>
            Please read these Terms and Conditions carefully before using the Service. Your access
            to and use of the Service is conditioned on your acceptance of and compliance with these
            Terms. These Terms apply to all visitors, users, and others who access or use the
            Service.
          </p>
          <p>
            By accessing or using the Service, you agree to be bound by these Terms. If you disagree
            with any part of the Terms, then you may not access the Service.
          </p>

          {/* Subscriptions */}
          <h2 className="text-3xl font-bold mt-8">Subscriptions</h2>
          <p>
            Certain parts of the Service are billed on a subscription basis ("Subscription(s)"). You
            will be billed in advance on a recurring and periodic basis ("Billing Cycle"). Billing
            cycles are set either on a monthly or annual basis, depending on the subscription plan
            you select when purchasing a Subscription.
          </p>
          <p>
            At the end of each Billing Cycle, your Subscription will automatically renew under the
            same conditions unless you cancel it or MagicRedact cancels it. You may cancel your
            Subscription renewal either through your online account management page or by contacting
            our customer support team.
          </p>
          <p>
            A valid payment method, including credit card or PayPal, must be provided to process the
            payment for your Subscription. You shall provide MagicRedact with complete billing
            information, including your full name, address, telephone number, and valid payment
            method details. By providing such information, you authorize us to charge all
            Subscription fees incurred through your account.
          </p>
          <p>
            If automatic billing fails for any reason, MagicRedact will issue an electronic invoice
            indicating that you must proceed manually, within a specified deadline, with full
            payment corresponding to the billing period.
          </p>

          {/* Fee Changes */}
          <h2 className="text-3xl font-bold mt-8">Fee Changes</h2>
          <p>
            MagicRedact may modify the Subscription fees at its sole discretion and at any time. Any
            fee change will become effective at the end of the current Billing Cycle.
          </p>
          <p>
            You will be provided with reasonable prior notice of any change in Subscription fees,
            giving you an opportunity to cancel your Subscription before the change takes effect.
            Your continued use of the Service after the fee change implies acceptance of the new
            fee.
          </p>

          {/* Refunds */}
          <h2 className="text-3xl font-bold mt-8">Refunds</h2>
          <p>
            Certain refund requests for Subscriptions may be considered on a case-by-case basis and
            may be granted at the sole discretion of MagicRedact
          </p>

          {/* Content */}
          <h2 className="text-3xl font-bold mt-8">Content</h2>
          <p>
            Our Service allows you to post, link, store, share, and otherwise make available certain
            information, text, graphics, videos, or other material ("Content"). You are responsible
            for the Content that you post on the Service, including its legality, reliability, and
            appropriateness.
          </p>
          <p>
            By posting Content to the Service, you grant us a non-exclusive, transferable,
            sublicensable, royalty-free, and worldwide license to use, modify, perform, display,
            reproduce, and distribute such Content on and through the Service. You retain all your
            rights to any Content you submit, post, or display on the Service and are responsible
            for protecting those rights.
          </p>
          <p>
            You represent that you either own the Content you submit or have the necessary licenses,
            rights, or permissions to use and share it.
          </p>

          {/* Accounts */}
          <h2 className="text-3xl font-bold mt-8">Accounts</h2>
          <p>
            When you create an account with us, you must provide information that is accurate,
            complete, and current at all times. Failure to do so constitutes a breach of these Terms
            and may result in immediate termination of your account.
          </p>
          <p>
            You are responsible for safeguarding the password that you use to access the Service and
            for any activities or actions under your account. You agree not to disclose your
            password to any third party and to notify us immediately of any breach of security or
            unauthorized use of your account.
          </p>

          {/* Intellectual Property */}
          <h2 className="text-3xl font-bold mt-8">Intellectual Property</h2>
          <p>
            The Service and its original content (excluding user-provided Content), features, and
            functionality are and will remain the exclusive property of MagicRedact and its
            licensors. The Service is protected by copyright, trademark, and other laws. Its design,
            layout, and other proprietary materials may not be used without prior written consent
            from MagicRedact
          </p>

          {/* Links To Other Web Sites */}
          <h2 className="text-3xl font-bold mt-8">Links To Other Web Sites</h2>
          <p>
            The Service may contain links to third-party websites or services that are not owned or
            controlled by MagicRedact We have no control over, and assume no responsibility for, the
            content or practices of these third-party websites or services. You acknowledge that
            MagicRedact is not liable for any harm or damages related to the use of such websites or
            services.
          </p>
          <p>
            We strongly advise you to review the terms and conditions and privacy policies of any
            third-party sites you visit.
          </p>

          {/* Termination */}
          <h2 className="text-3xl font-bold mt-8">Termination</h2>
          <p>
            We may terminate or suspend your account immediately, without prior notice or liability,
            if you breach these Terms. Upon termination, your right to use the Service will
            immediately cease. If you wish to terminate your account, you may simply discontinue
            using the Service.
          </p>

          {/* Limitation Of Liability */}
          <h2 className="text-3xl font-bold mt-8">Limitation Of Liability</h2>
          <p>
            In no event shall MagicRedact , nor its directors, employees, partners, agents,
            suppliers, or affiliates, be liable for any indirect, incidental, special,
            consequential, or punitive damages (including, without limitation, loss of profits,
            data, use, goodwill, or other intangible losses) arising out of your access to or use
            of, or inability to access or use, the Service; any conduct or content of any third
            party on the Service; any content obtained from the Service; or unauthorized access,
            use, or alteration of your transmissions or content.
          </p>
          <p>
            This limitation applies regardless of the legal theory on which any claim is based, even
            if MagicRedact has been advised of the possibility of such damages.
          </p>

          {/* Disclaimer */}
          <h2 className="text-3xl font-bold mt-8">Disclaimer</h2>
          <p>
            Your use of the Service is at your sole risk. The Service is provided on an "AS IS" and
            "AS AVAILABLE" basis, without warranties of any kind, whether express or implied,
            including but not limited to warranties of merchantability, fitness for a particular
            purpose, non-infringement, or performance.
          </p>
          <p>
            MagicRedact does not guarantee that the Service will operate uninterrupted, be
            error-free, or meet your requirements.{' '}
            <strong>
              Note that MagicRedact is not HIPAA compliant and should not be used for processing
              HIPAA-protected information.
            </strong>
          </p>

          {/* Governing Law */}
          <h2 className="text-3xl font-bold mt-8">Governing Law</h2>
          <p>
            These Terms shall be governed by and construed in accordance with the laws of New York,
            United States, without regard to its conflict of law principles. If any provision of
            these Terms is found to be invalid or unenforceable by a court, the remaining provisions
            will remain in full effect. These Terms constitute the entire agreement between you and
            MagicRedact regarding your use of the Service.
          </p>

          {/* Changes */}
          <h2 className="text-3xl font-bold mt-8">Changes</h2>
          <p>
            We reserve the right, at our sole discretion, to modify or replace these Terms at any
            time. If a revision is material, we will provide you with at least 30 days' notice
            before the new terms take effect. Your continued use of the Service after those
            revisions indicates your acceptance of the new terms. If you do not agree to the new
            terms, please stop using the Service.
          </p>

          {/* Contact Us */}
          <h2 className="text-3xl font-bold mt-8">Contact Us</h2>
          <p>
            If you have any questions about these Terms, please contact us at{' '}
            <Link href={`mailto:${CONFIG.support.email}`} className="text-primary hover:underline">
              {CONFIG.support.email}
            </Link>
          </p>
        </div>
      </div>
      <LinksFooter />
    </>
  );
}
