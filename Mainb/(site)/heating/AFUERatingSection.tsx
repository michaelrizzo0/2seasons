"use client";

import Link from "next/link";

export default function AFUERatingSection() {
  return (
    <section className="max-w-7xl mx-auto px-6 sm:px-8">
      <div className="glass rounded-xl2 p-8 md:p-12">
        <div className="text-center mb-8">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Understanding AFUE Ratings
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            AFUE (Annual Fuel Utilization Efficiency) measures how efficiently your furnace converts
            fuel into heat. Higher AFUE means lower heating bills.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-8">
          {/* What is AFUE? */}
          <div className="bg-white/5 rounded-xl p-6 border border-white/10">
            <h3 className="text-2xl font-bold mb-4 text-blue-400">What is AFUE?</h3>
            <p className="text-white/80 leading-relaxed mb-4">
              AFUE stands for Annual Fuel Utilization Efficiency. It&apos;s a measure of how much fuel your
              furnace converts into usable heat versus how much is wasted through the exhaust.
            </p>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-xl flex-shrink-0">→</span>
                <p className="text-white/75 text-sm">
                  <strong>98% AFUE:</strong> 98 cents of every dollar goes to heating your home,
                  2 cents is wasted (Ion™ System Series)
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-xl flex-shrink-0">→</span>
                <p className="text-white/75 text-sm">
                  <strong>96-97% AFUE:</strong> 96-97 cents of every dollar heats your home
                  (QuietComfort® & Deluxe Series)
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-xl flex-shrink-0">→</span>
                <p className="text-white/75 text-sm">
                  <strong>80-95% AFUE:</strong> 80-95 cents of every dollar heats your home
                  (Performance Series)
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-xl flex-shrink-0">→</span>
                <p className="text-white/75 text-sm">
                  <strong>Old Furnaces (60-70% AFUE):</strong> Up to 40 cents of every dollar is wasted
                </p>
              </div>
            </div>
          </div>

          {/* Cost Savings */}
          <div className="bg-white/5 rounded-xl p-6 border border-white/10">
            <h3 className="text-2xl font-bold mb-4 text-blue-400">Real Cost Savings</h3>
            <p className="text-white/80 leading-relaxed mb-4">
              Upgrading from an old 60% AFUE furnace to a new high-efficiency model can save you
              hundreds of dollars every year on heating bills.
            </p>
            <div className="space-y-4">
              <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-blue-400 font-semibold mb-2">Example Savings Scenario:</p>
                <p className="text-white/75 text-sm leading-relaxed">
                  Average Wisconsin home spending $1,500/year with an old 60% AFUE furnace could
                  save $550-$630/year by upgrading to a 98% AFUE Ion™ System furnace.
                </p>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-white/70">Old 60% AFUE Furnace:</span>
                  <span className="text-white font-medium">$1,500/year</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-white/70">New 98% AFUE Furnace:</span>
                  <span className="text-blue-400 font-semibold">$870-$950/year</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-white/70 font-bold">Annual Savings:</span>
                  <span className="text-blue-400 font-bold text-lg">$550-$630</span>
                </div>
              </div>
              <p className="text-white/60 text-xs italic mt-4">
                *Savings based on average Wisconsin/Illinois heating needs with natural gas.
                Actual savings vary by home size, insulation, usage, and fuel costs.
              </p>
            </div>
          </div>
        </div>

        {/* AFUE Comparison Chart */}
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-2xl font-bold mb-6 text-center text-blue-400">
            AFUE Rating Comparison
          </h3>
          <div className="space-y-4">
            {[
              {
                range: "98% AFUE",
                category: "Premium Efficiency",
                description: "Ion™ System Series - Highest efficiency available",
                efficiency: "98%",
                waste: "2%",
                color: "bg-blue-600"
              },
              {
                range: "96-97% AFUE",
                category: "High Efficiency",
                description: "QuietComfort® & Deluxe Series - Excellent efficiency",
                efficiency: "96-97%",
                waste: "3-4%",
                color: "bg-blue-500"
              },
              {
                range: "90-95% AFUE",
                category: "Moderate-High Efficiency",
                description: "Performance Series (select models) - Good efficiency",
                efficiency: "90-95%",
                waste: "5-10%",
                color: "bg-blue-400"
              },
              {
                range: "80% AFUE",
                category: "Standard Efficiency",
                description: "Performance Series - Entry-level efficiency",
                efficiency: "80%",
                waste: "20%",
                color: "bg-blue-300"
              },
              {
                range: "60-70% AFUE",
                category: "Old/Inefficient",
                description: "Furnaces 15+ years old - Time to upgrade!",
                efficiency: "60-70%",
                waste: "30-40%",
                color: "bg-red-500"
              }
            ].map((rating) => (
              <div key={rating.range} className="flex items-center gap-4">
                <div className="w-32 flex-shrink-0">
                  <p className="font-bold text-white">{rating.range}</p>
                  <p className="text-xs text-white/60">{rating.category}</p>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="h-10 sm:h-8 bg-white/10 rounded-full overflow-hidden flex items-stretch">
                    <div
                      className={`${rating.color} flex items-center justify-center text-white font-semibold px-1 sm:px-2`}
                      style={{ width: rating.efficiency.replace('%', '') + '%' }}
                    >
                      <span className="text-[10px] sm:text-xs whitespace-nowrap overflow-hidden text-ellipsis">
                        {rating.efficiency} <span className="hidden sm:inline">Heating</span>
                      </span>
                    </div>
                    <div className="bg-white/5 flex items-center justify-center text-white/60 flex-1 px-1 sm:px-2">
                      <span className="text-[10px] sm:text-xs whitespace-nowrap overflow-hidden text-ellipsis">
                        {rating.waste} <span className="hidden sm:inline">Waste</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="w-64 flex-shrink-0 hidden lg:block">
                  <p className="text-sm text-white/75">{rating.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-white/75 mb-4">
            Ready to start saving on your heating bills with a high-efficiency Tempstar® furnace?
          </p>
          <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
            Schedule Your Free Estimate
          </Link>
        </div>
      </div>
    </section>
  );
}
