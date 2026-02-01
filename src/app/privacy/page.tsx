export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-20 bg-black/90 text-amber-100">
      <div className="max-w-2xl w-full bg-[#101b24]/80 border border-amber-700/40 rounded-2xl p-8 shadow-xl">
        <h1 className="text-3xl font-extrabold mb-6 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Privacy Policy</h1>
        <p className="mb-4">Last updated: August 21, 2025</p>
  <p className="mb-4">AnimeHaus (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website and services.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Information We Collect</h2>
        <ul className="list-disc ml-6 mb-4">
          <li>Account information (username, email, password)</li>
          <li>Gameplay data (scores, achievements, logbook entries)</li>
          <li>Usage data (pages visited, interactions)</li>
          <li>Cookies and similar technologies</li>
        </ul>
        <h2 className="text-xl font-semibold mt-8 mb-2">How We Use Your Information</h2>
        <ul className="list-disc ml-6 mb-4">
          <li>To provide and improve our services</li>
          <li>To personalize your experience</li>
          <li>To communicate with you</li>
          <li>To ensure security and prevent abuse</li>
        </ul>
        <h2 className="text-xl font-semibold mt-8 mb-2">Sharing Your Information</h2>
        <p className="mb-4">We do not sell your personal information. We may share data with service providers for hosting, analytics, or legal compliance.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Your Rights</h2>
        <ul className="list-disc ml-6 mb-4">
          <li>Access, update, or delete your account information</li>
          <li>Opt out of non-essential communications</li>
          <li>Request data deletion by contacting us</li>
        </ul>
        <h2 className="text-xl font-semibold mt-8 mb-2">Contact Us</h2>
        <p className="mb-4">If you have questions about this policy, email <a href="mailto:contact@onepiecehaus.com" className="underline">contact@onepiecehaus.com</a>.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Changes to This Policy</h2>
        <p>We may update this Privacy Policy. Changes will be posted on this page with the updated date.</p>
      </div>
    </div>
  );
}
