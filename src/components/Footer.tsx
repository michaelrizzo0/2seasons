// src/components/Footer.tsx
// Footer for 2 Seasons Heating & Cooling
// Sources used for details (phones, addresses, hours):
// - Main and regional phones + addresses: homepage "Trust the Heating and Cooling Experts" section
// - Mailing addresses and hours: Contact page
// - Public email: contact page snippet (site uses Yext placeholders on-page)

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand / Tagline */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-2">2 Seasons Heating &amp; Cooling</h3>
          <p className="text-xs sm:text-sm">Licensed, bonded, and insured. Family &amp; locally owned.</p>
          <p className="mt-2 text-xs sm:text-sm">Emergency Service Available at No Extra Charge.</p>
        </div>

        {/* Contact */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-2">Contact Us</h3>
          <ul className="space-y-1 text-xs sm:text-sm">
            <li className="break-words">Main: <a href="tel:+12622755800" className="hover:text-accent transition">(262) 275-5800</a></li>
            <li className="break-words">Toll Free: <a href="tel:+18669899670" className="hover:text-accent transition">(866) 989-9670</a></li>
            <li className="break-words"><a href="mailto:2seasonsheating@gmail.com" className="hover:text-accent transition">2seasonsheating@gmail.com</a></li>
          </ul>
        </div>

        {/* Address */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-2">Mailing Address</h3>
          <address className="not-italic text-xs sm:text-sm">
            <div>104 N. Main Street<br />Walworth, WI 53184-9780</div>
          </address>
        </div>

        {/* Business Hours */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-2">Business Hours</h3>
          <p className="text-xs sm:text-sm"><strong>Emergency:</strong> 24/7 at no additional charge</p>
          <p className="mt-2 text-xs sm:text-sm"><strong>Showroom:</strong> Mon–Sat, 8:00 AM – 4:00 PM</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-3">
        <small className="text-xs sm:text-sm text-center sm:text-left">© {year} 2 Seasons Heating &amp; Cooling. All rights reserved.</small>
        <nav className="flex gap-4 flex-wrap justify-center sm:justify-end">
          <a className="underline text-xs sm:text-sm hover:text-accent transition" href="/privacy">Privacy</a>
          <a className="underline text-xs sm:text-sm hover:text-accent transition" href="/terms">Terms</a>
          <a className="underline text-xs sm:text-sm hover:text-accent transition" href="/contact">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
