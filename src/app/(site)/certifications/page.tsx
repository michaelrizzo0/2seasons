import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Certifications & Credentials | 2 Seasons Heating & Cooling",
  description:
    "2 Seasons holds industry-leading certifications including Tempstar Elite Dealer, BBB Accredited Business, EPA, NATE, and manufacturer authorizations from Navien and Aprilaire.",
};

export default function CertificationsPage() {
  return (
    <div className="space-y-20">
      {/* Hero Section */}
      <section className="relative rounded-xl2 overflow-hidden min-h-[400px] flex items-center">
        <div className="absolute inset-0">
          <Image
            src="/images/hero-tempstar.png"
            alt="Certified HVAC technicians"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/40" />

        <div className="relative z-10 px-6 md:px-12 py-24 max-w-4xl">
          <h1 className="text-5xl md:text-6xl font-bold text-white drop-shadow-2xl">
            Certifications & Credentials
          </h1>
          <p className="mt-4 text-2xl text-white/90 drop-shadow-lg">
            Industry-leading qualifications and manufacturer authorizations
          </p>
        </div>
      </section>

      {/* Elite Dealer Status */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <div className="flex items-center gap-4 mb-6">
            <span className="text-6xl">🏆</span>
            <div>
              <h2 className="text-4xl font-bold">Tempstar® Elite Dealer</h2>
              <p className="text-xl text-blue-400 mt-1">Less than 5% of dealers nationwide</p>
            </div>
          </div>
          <div className="space-y-4 text-lg text-white/85 leading-relaxed">
            <p>
              We&apos;re proud to be one of the select few HVAC contractors to achieve Tempstar Elite
              Dealer status. This prestigious recognition is awarded only to dealers who demonstrate:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Exceptional technical expertise and training</li>
              <li>Outstanding customer service and satisfaction</li>
              <li>Commitment to continuous education</li>
              <li>Access to priority support and resources</li>
              <li>Extended warranty coverage for customers</li>
            </ul>
            <p className="pt-4">
              This means you get the best training, support, and warranties when you choose 2 Seasons.
            </p>
          </div>
        </div>
      </section>

      {/* Professional Certifications */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Professional Certifications</h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Our technicians maintain the highest industry certifications
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {[
            {
              title: "EPA Section 608 Certified",
              icon: "🔬",
              desc: "All technicians are certified by the Environmental Protection Agency to handle refrigerants safely and legally. This federal certification ensures proper handling of HVAC systems and environmental protection.",
            },
            {
              title: "NATE Certified Technicians",
              icon: "📜",
              desc: "North American Technician Excellence (NATE) certification is the leading credential for HVAC technicians. Our team undergoes rigorous testing to prove their technical knowledge and expertise.",
            },
            {
              title: "Factory-Trained & Certified",
              icon: "🎓",
              desc: "Our technicians receive ongoing factory training directly from equipment manufacturers, ensuring they're up-to-date on the latest HVAC technology and installation techniques.",
            },
            {
              title: "Background Checked & Insured",
              icon: "🛡️",
              desc: "Every technician undergoes comprehensive background checks and is fully insured. Your safety and security are our top priorities when we enter your home.",
            },
          ].map((cert) => (
            <div key={cert.title} className="glass rounded-xl2 p-8">
              <div className="text-6xl mb-4">{cert.icon}</div>
              <h3 className="text-2xl font-semibold mb-3">{cert.title}</h3>
              <p className="text-white/75 leading-relaxed">{cert.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Manufacturer Authorizations */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Manufacturer Authorizations</h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Authorized dealer and installer for leading HVAC brands
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              brand: "Tempstar®",
              status: "Elite Dealer",
              benefits: [
                "Extended warranties",
                "Priority support",
                "Factory-trained technicians",
                "Genuine parts guarantee",
              ],
            },
            {
              brand: "Navien",
              status: "Authorized Dealer",
              benefits: [
                "Tankless water heaters",
                "Combi boilers",
                "High-efficiency systems",
                "Extended warranty coverage",
              ],
            },
            {
              brand: "Aprilaire",
              status: "Authorized Dealer",
              benefits: [
                "Indoor air quality expert",
                "Humidification systems",
                "Air filtration",
                "Ventilation solutions",
              ],
            },
            {
              brand: "Honeywell Home",
              status: "Pro Installer",
              benefits: [
                "Smart thermostat certified",
                "Home automation systems",
                "Wi-Fi controls",
                "Zoning systems",
              ],
            },
            {
              brand: "Trane",
              status: "Comfort Specialist",
              benefits: [
                "Residential HVAC systems",
                "Commercial equipment",
                "Variable speed technology",
                "CleanEffects™ air cleaners",
              ],
            },
          ].map((auth) => (
            <div key={auth.brand} className="glass rounded-xl2 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">{auth.brand}</h3>
                <span className="text-blue-400 text-2xl">✓</span>
              </div>
              <p className="text-blue-400 text-sm font-medium mb-4">{auth.status}</p>
              <ul className="space-y-2 text-sm text-white/70">
                {auth.benefits.map((benefit, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-blue-400 mt-0.5">•</span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Safety & Compliance */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl font-bold mb-6 text-center">Safety & Compliance</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-2xl font-semibold mb-4 text-blue-400">Licensing & Insurance</h3>
              <ul className="space-y-3 text-white/80">
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>Licensed in Wisconsin and Illinois</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>Full liability insurance coverage</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>Workers compensation insurance</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>Bonded and insured technicians</span>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-2xl font-semibold mb-4 text-blue-400">Ongoing Training</h3>
              <ul className="space-y-3 text-white/80">
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>Annual factory training updates</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>Safety protocol certification</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>New technology workshops</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-blue-400 text-xl">✓</span>
                  <span>Customer service training</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-6 sm:px-8 text-center pb-8">
        <div className="glass rounded-xl2 p-12">
          <h2 className="text-4xl font-bold mb-4">
            Trust the Certified Professionals
          </h2>
          <p className="text-xl text-white/80 mb-8">
            Our certifications mean peace of mind for you
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/schedule" className="btn btn-primary" style={{ width: '240px' }}>
              Schedule Service
            </Link>
            <a href="tel:+12625555555" className="btn btn-outline" style={{ width: '240px' }}>
              📞 Call (262) 555-5555
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
