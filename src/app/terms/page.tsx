export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-20 bg-black/90 text-amber-100">
      <div className="max-w-2xl w-full bg-[#101b24]/80 border border-amber-700/40 rounded-2xl p-8 shadow-xl">
        <h1 className="text-3xl font-extrabold mb-6 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Terms of Service</h1>
        <p className="mb-4">Last updated: August 21, 2025</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Acceptance of Terms</h2>
  <p className="mb-4">By using AnimeHaus, you agree to these Terms of Service and our Privacy Policy. If you do not agree, please do not use our website.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Use of Service</h2>
        <ul className="list-disc ml-6 mb-4">
          <li>You must be at least 13 years old to use AnimeHaus.</li>
          <li>You agree not to misuse the service or attempt unauthorized access.</li>
          <li>Content and features may change or be discontinued at any time.</li>
        </ul>
        <h2 className="text-xl font-semibold mt-8 mb-2">Intellectual Property</h2>
        <p className="mb-4">All content, trademarks, and logos on AnimeHaus are the property of their respective owners. Fan art and game content are for entertainment and educational purposes only.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Disclaimer</h2>
        <p className="mb-4">AnimeHaus is a fan project and is not affiliated with, endorsed by, or sponsored by the creators of One Piece or any related entities.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Limitation of Liability</h2>
        <p className="mb-4">We are not liable for any damages or losses resulting from your use of AnimeHaus.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Governing Law</h2>
        <p className="mb-4">These terms are governed by the laws of your country of residence.</p>
        <h2 className="text-xl font-semibold mt-8 mb-2">Contact</h2>
        <p>If you have questions about these terms, email <a href="mailto:contact@onepiecehaus.com" className="underline">contact@onepiecehaus.com</a>.</p>
      </div>
    </div>
  );
}
