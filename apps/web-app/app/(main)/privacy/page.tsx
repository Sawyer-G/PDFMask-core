import { LinksFooter } from '@/components/editor/components/links-footer';
import { CONFIG } from '@/config';
import { generateMetadata } from '@/utils/metadata';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata = generateMetadata();

export default function PrivacyPolicy() {
  return (
    <>
      <div className="container max-w-4xl mx-auto py-8 px-4">
        <div className="space-y-8">
          <h1 className="text-4xl font-bold">Privacy Policy</h1>
          <p className="font-medium">Last updated: February 7th, 2025</p>
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">TL;DR</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p>
              MagicRedact processes documents in two ways:
              <br />
              1. <strong>Manual Processing (Local)</strong>: All redaction happens in your
              browser—nothing is uploaded.
              <br />
              2. <strong>Auto-Redaction (Server-Based)</strong>: Documents are securely uploaded,
              processed, and then permanently deleted.
              </p>
              <p className="mt-2 font-medium">
              Please note: MagicRedact is not HIPAA compliant.
              </p>
            </CardContent>
          </Card>
          <p>
            We respect your privacy and the importance of the information you entrust to
            MagicRedact. This Privacy Policy describes our policies and procedures on the
            collection, use, and disclosure of your information when you use our Service and
            explains your privacy rights and how the law protects you.
          </p>
          <p>
            By accessing or using the Service, you expressly consent to our collection, use, and
            disclosure of the information that you provide as described in this Privacy Policy.
          </p>

          <h2 className="text-3xl font-bold mt-8">Interpretation and Definitions</h2>
          <h3 className="text-2xl font-semibold mt-4">Interpretation</h3>
          <p>
            The words with the initial letter capitalized have meanings defined under the following
            conditions. These definitions apply regardless of whether they appear in singular or
            plural.
          </p>
          <h3 className="text-2xl font-semibold mt-4">Definitions</h3>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>
              <span className="font-medium">Account</span> means a unique account created for you
              to access our Service.
            </li>
            <li>
              <span className="font-medium">Company</span> (referred to as "the Company", "We",
              "Us", or "Our") refers to MagicRedact
            </li>
            <li>
              <span className="font-medium">Service</span> refers to the MagicRedact application,
              website, and related services.
            </li>
            <li>
              <span className="font-medium">Document Processing Methods</span> means either Manual
              Processing (where documents are processed locally in your browser) or Auto-Redaction
              (where documents are processed on our servers).
            </li>
            <li>
              <span className="font-medium">Personal Data</span> means any information that
              directly or indirectly identifies an individual.
            </li>
            <li>
              <span className="font-medium">Usage Data</span> refers to data collected
              automatically from your use of our Service.
            </li>
          </ul>

          <h2 className="text-3xl font-bold mt-8">Document Processing and Data Collection</h2>
          <h3 className="text-2xl font-semibold mt-4">Document Processing Methods</h3>
          <p>Our Service provides two distinct methods for processing documents:</p>
          <ol className="list-decimal list-inside space-y-4 ml-4">
            <li>
              <span className="font-medium">Manual Processing (Local)</span>
              <p>
                When you choose to manually redact documents, all processing occurs locally in your
                web browser. The documents and images never leave your device, ensuring the complete
                privacy of your sensitive information.
              </p>
            </li>
            <li>
              <span className="font-medium">Auto-Redaction (Server-Based)</span>
              <p>
                When you use our Auto-Redaction feature, documents are securely transmitted to our
                servers where they are processed to identify sensitive information. Immediately
                after processing, the documents/images are permanently deleted from our servers. No
                copies are retained.
              </p>
            </li>
          </ol>

          <h3 className="text-2xl font-semibold mt-4">Personal Data Collection</h3>
          <p>
            While using our Service, we may ask you to provide certain personal information to
            contact or identify you. This personal information may include:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Email address</li>
            <li>First and last name</li>
            <li>
              Payment information (processed securely by our third-party payment processor)
            </li>
            <li>Any other information you choose to provide</li>
          </ul>

          <h3 className="text-2xl font-semibold mt-4">Usage Data</h3>
          <p>
            We automatically collect data on how you interact with our Service. This may include
            your browser type, browser version, the pages you visit, the dates and times of your
            visits, the time spent on pages, unique device identifiers, and other diagnostic
            information.
          </p>

          <h2 className="text-3xl font-bold mt-8">Use of Your Data</h2>
          <p>We use the collected data for various purposes, including:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Providing and maintaining our Service</li>
            <li>Notifying you about changes or updates to our Service</li>
            <li>Processing transactions and payments</li>
            <li>Offering customer support and responding to your inquiries</li>
            <li>Analyzing usage patterns to improve our Service</li>
            <li>Detecting, preventing, and addressing technical issues</li>
          </ul>

          <h2 className="text-3xl font-bold mt-8">Data Retention and Deletion</h2>
          <p>
            For our Auto-Redaction service, all processed documents and images are automatically and
            permanently deleted from our servers after processing is complete. We do not retain
            copies of any documents.
          </p>
          <p>
            Personal Data and Usage Data collected to provide our Service are retained only as long
            as necessary for the purposes set forth in this Privacy Policy or as required by
            applicable laws.
          </p>

          <h2 className="text-3xl font-bold mt-8">Disclosure of Personal Information</h2>
          <p>We may share your personal information in the following circumstances:</p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>
              <span className="font-medium">Business Transactions:</span> In the event of a merger,
              acquisition, or asset sale, your data may be transferred.
            </li>
            <li>
              <span className="font-medium">Service Providers:</span> We may share your data with
              third-party vendors (e.g., payment processors, analytics, cloud providers) who help
              us provide our Service.
            </li>
            <li>
              <span className="font-medium">Legal Requirements:</span> We may disclose your
              information when required to do so by law or in response to valid requests from
              public authorities.
            </li>
          </ul>

          <h2 className="text-3xl font-bold mt-8">Security of Your Personal Data</h2>
          <p>
            The security of your data is important to us. We have implemented commercially
            reasonable safeguards, including physical, electronic, and procedural measures, to
            protect your Personal Data. Specifically:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>
              Manual Processing occurs solely within your browser, ensuring no data transmission.
            </li>
            <li>
              Data transmitted for Auto-Redaction is encrypted with industry-standard protocols.
            </li>
            <li>We enforce strict access controls on our processing systems.</li>
            <li>
              All processed documents are permanently deleted immediately after processing.
            </li>
          </ul>
          <p>
            While we strive to protect your Personal Data, no transmission method or storage system
            is completely 100% secure.
          </p>

          <h2 className="text-3xl font-bold mt-8">Your Data Protection Rights</h2>
          <p>
            Depending on your jurisdiction, you may have the following rights regarding your
            Personal Data:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>The right to access your Personal Data</li>
            <li>The right to rectify or correct inaccurate data</li>
            <li>
              The right to request deletion of your Personal Data (subject to certain exceptions)
            </li>
            <li>The right to restrict or object to our processing of your data</li>
            <li>The right to data portability</li>
            <li>The right to withdraw consent (where applicable)</li>
          </ul>

          <h2 className="text-3xl font-bold mt-8">Children's Privacy</h2>
          <p>
            Our Service is not directed to children under the age of 13. We do not knowingly
            collect Personal Data from children under 13. If you believe that a child under 13 has
            provided us with Personal Data, please contact us immediately so we can remove that
            information.
          </p>

          <h2 className="text-3xl font-bold mt-8">Changes to This Privacy Policy</h2>
          <p>
            We may update our Privacy Policy from time to time. Any changes will be posted on this
            page with an updated "Last updated" date. You are advised to review this Privacy Policy
            periodically to be informed about how we are protecting your information.
          </p>

          <h2 className="text-3xl font-bold mt-8">Contact Us</h2>
          <p>
            If you have any questions or concerns about this Privacy Policy, please contact me at{' '}
            <Link href={`mailto:${CONFIG.support.email}`} className="text-primary hover:underline">
              {CONFIG.support.email}
            </Link>
          </p>

          <h2 className="text-3xl font-bold mt-8">State Specific Addendums</h2>
          <p>This section supplements our Privacy Policy for residents of certain states.</p>
          <h3 className="text-2xl font-semibold mt-4">California Privacy Rights (CCPA)</h3>
          <p>California residents have the right to request:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Disclosure of the categories of Personal Data we collect about you</li>
            <li>Access to the specific pieces of Personal Data we hold about you</li>
            <li>Request deletion of your Personal Data</li>
            <li>
              Opt out of the sale of your Personal Data (please note, we do not sell your data)
            </li>
          </ul>
          <h3 className="text-2xl font-semibold mt-4">European Union Data Protection (GDPR)</h3>
          <p>
            If you are located in the European Economic Area, you have certain rights regarding your
            Personal Data, including the right to access, correct, or delete your information.
            Please contact us to exercise these rights.
          </p>
          <h3 className="text-2xl font-semibold mt-4">Canada Privacy – PIPEDA</h3>
          <p>
            Residents of Canada have rights under the Personal Information Protection and Electronic
            Documents Act (PIPEDA). To exercise these rights, please contact us.
          </p>
        </div>
      </div>
      <LinksFooter />
    </>
  );
}
