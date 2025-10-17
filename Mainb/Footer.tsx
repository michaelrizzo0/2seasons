// src/components/Footer.tsx
// Footer for 2 Seasons Heating & Cooling
// Sources used for details (phones, addresses, hours):
// - Main and regional phones + addresses: homepage "Trust the Heating and Cooling Experts" section
// - Mailing addresses and hours: Contact page
// - Public email: contact page snippet (site uses Yext placeholders on-page)

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer mt-16">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-12 sm:py-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand / Tagline */}
        <div>
          <h3 className="text-base font-semibold mb-3 text-gray-900 dark:text-white">2 Seasons Heating &amp; Cooling</h3>
          <div className="space-y-2">
            <p className="text-sm text-gray-700 dark:text-white/70">Licensed, bonded, and insured.</p>
            <p className="text-sm text-gray-700 dark:text-white/70">Family &amp; locally owned.</p>
            <p className="text-sm text-gray-700 dark:text-white/70">Emergency Service Available.</p>
          </div>
        </div>

        {/* Contact Info - Main Phone & Email */}
        <div>
          <h3 className="text-base font-semibold mb-3 text-gray-900 dark:text-white">Contact</h3>
          <div className="space-y-2">
            <p className="text-sm text-gray-800 dark:text-white/90">
              <a href="tel:+12622755800" className="hover:text-accent transition-colors">(262) 275-5800</a>
            </p>
            <p className="text-sm text-gray-800 dark:text-white/90 break-words">
              <a href="mailto:2seasonsheating@gmail.com" className="hover:text-accent transition-colors">2seasonsheating@gmail.com</a>
            </p>
          </div>
        </div>

        {/* Hours */}
        <div>
          <h3 className="text-base font-semibold mb-3 text-gray-900 dark:text-white">Hours</h3>
          <div className="space-y-2">
            <p className="text-sm text-gray-800 dark:text-white/90"><strong>Emergency:</strong> 24/7</p>
            <p className="text-sm text-gray-800 dark:text-white/90"><strong>Showroom:</strong> Mon–Sat</p>
            <p className="text-sm text-gray-700 dark:text-white/70 pl-0">8AM–4PM</p>
          </div>
        </div>

        {/* Location */}
        <div>
          <h3 className="text-base font-semibold mb-3 text-gray-900 dark:text-white">Location</h3>
          <address className="not-italic text-sm text-gray-800 dark:text-white/90 leading-relaxed">
            104 N. Main St<br />
            Walworth, WI 53184
          </address>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-6 border-t border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <small className="text-sm text-gray-600 dark:text-white/60 text-center sm:text-left">© {year} 2 Seasons Heating &amp; Cooling LLC. All rights reserved.</small>
        <nav className="flex gap-6 flex-wrap justify-center sm:justify-end">
          <a className="text-sm text-gray-600 dark:text-white/60 hover:text-accent transition-colors" href="/privacy">Privacy</a>
          <a className="text-sm text-gray-600 dark:text-white/60 hover:text-accent transition-colors" href="/terms">Terms</a>
          <a className="text-sm text-gray-600 dark:text-white/60 hover:text-accent transition-colors" href="/contact">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
