# UI Patterns for New Features

**Supplement to UI_GUIDELINES.md**
**Date:** October 14, 2025
**Version:** 2.0

This document provides UI patterns and guidelines for the newly implemented features: Advanced Search, Payment System, Metrics Dashboard, and Third-Party Integrations.

---

## Table of Contents

1. [Advanced Search (⌘K) Patterns](#advanced-search-patterns)
2. [Payment & Billing Patterns](#payment--billing-patterns)
3. [Metrics Dashboard Patterns](#metrics-dashboard-patterns)
4. [Integration Settings Patterns](#integration-settings-patterns)
5. [Common Components](#common-components)

---

## Advanced Search (⌘K) Patterns

### Command Palette

**Activation:**
- Keyboard: `⌘K` (Mac) or `Ctrl+K` (Windows/Linux)
- Click: Search icon in header

**Visual Design:**
```tsx
<div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm">
  <div className="mx-auto mt-20 max-w-2xl rounded-lg bg-white shadow-2xl">
    <SearchInput />
    <SearchResults />
    <SearchFooter />
  </div>
</div>
```

**Input Field:**
- Autofocus on open
- Clear button when text present
- Loading spinner during search
- "Searching..." placeholder text

**Results Display:**
- Group by entity type (Customers, Bookings, Invoices, etc.)
- Max 5 results per group
- "See all X results" link for each group
- Keyboard navigation (↑↓ arrows, Enter to select)
- Relevance score badge (optional, for debugging)

**Empty State:**
```
🔍 No results found
Try different keywords or check spelling
```

**Keyboard Shortcuts:**
- `Esc` - Close palette
- `↑↓` - Navigate results
- `Enter` - Select result
- `⌘↵` - Open in new tab

### Search Result Item

**Structure:**
```tsx
<div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
  <Icon className="h-5 w-5 text-gray-400" />
  <div className="flex-1 min-w-0">
    <div className="font-medium text-gray-900 truncate">
      {title}
    </div>
    <div className="text-sm text-gray-500 truncate">
      {subtitle}
    </div>
  </div>
  {badge && <Badge>{badge}</Badge>}
</div>
```

**Icons by Entity:**
- Customer: `UserIcon`
- Booking: `CalendarIcon`
- Invoice: `DocumentTextIcon`
- Employee: `UsersIcon`
- Equipment: `WrenchIcon`
- Service Request: `ChatBubbleIcon`

### Saved Searches

**Display:**
```tsx
<div className="border-b px-4 py-2">
  <div className="text-xs font-semibold text-gray-500 uppercase">
    Saved Searches
  </div>
  {savedSearches.map(search => (
    <SavedSearchItem key={search.id} search={search} />
  ))}
</div>
```

**Saved Search Item:**
```tsx
<button className="flex w-full items-center justify-between px-2 py-1.5 hover:bg-gray-50 rounded">
  <div className="flex items-center gap-2">
    <StarIcon className={search.isFavorite ? 'text-yellow-400' : 'text-gray-300'} />
    <span className="text-sm">{search.name}</span>
  </div>
  <span className="text-xs text-gray-400">{search.useCount} uses</span>
</button>
```

### Recent Searches

**Display (below saved searches):**
```tsx
<div className="px-4 py-2">
  <div className="text-xs font-semibold text-gray-500 uppercase">
    Recent
  </div>
  {recentSearches.map(search => (
    <div className="text-sm text-gray-600 px-2 py-1 hover:bg-gray-50 rounded cursor-pointer">
      {search.query}
    </div>
  ))}
</div>
```

### Search Filters (Advanced)

**Filter Tray (optional, toggle with filter icon):**
```tsx
<div className="border-t px-4 py-3 bg-gray-50">
  <div className="grid grid-cols-2 gap-2">
    <Select label="Entity" options={entities} />
    <DateRangePicker label="Date Range" />
    <MultiSelect label="Status" options={statuses} />
    <MultiSelect label="Categories" options={categories} />
  </div>
</div>
```

---

## Payment & Billing Patterns

### Payment Method Card

**Display:**
```tsx
<div className="border rounded-lg p-4 flex items-center justify-between">
  <div className="flex items-center gap-3">
    <CreditCardIcon className="h-8 w-8 text-gray-400" />
    <div>
      <div className="font-medium">•••• {method.last4}</div>
      <div className="text-sm text-gray-500">
        Expires {method.expMonth}/{method.expYear}
      </div>
    </div>
  </div>
  {method.isDefault && (
    <Badge variant="success">Default</Badge>
  )}
  <DropdownMenu>
    <MenuItem>Set as Default</MenuItem>
    <MenuItem>Remove</MenuItem>
  </DropdownMenu>
</div>
```

**Add Payment Method Button:**
```tsx
<button className="w-full border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-primary-500">
  <PlusIcon className="h-8 w-8 mx-auto text-gray-400" />
  <div className="mt-2 text-sm font-medium">Add Payment Method</div>
</button>
```

### Payment Form

**Stripe Elements:**
```tsx
<form onSubmit={handlePayment}>
  <CardElement
    options={{
      style: {
        base: {
          fontSize: '16px',
          color: '#1f2937',
          '::placeholder': { color: '#9ca3af' },
        },
      },
    }}
  />

  <div className="mt-4 flex items-center gap-2">
    <input type="checkbox" id="save-card" />
    <label htmlFor="save-card">Save for future payments</label>
  </div>

  <Button type="submit" loading={loading} className="mt-6 w-full">
    Pay ${amount.toFixed(2)}
  </Button>
</form>
```

### Subscription Card

**Display:**
```tsx
<div className="border rounded-lg p-6">
  <div className="flex justify-between items-start">
    <div>
      <h3 className="font-semibold text-lg">{plan.name}</h3>
      <p className="text-3xl font-bold mt-2">
        ${plan.amount}
        <span className="text-base font-normal text-gray-500">
          /{plan.frequency}
        </span>
      </p>
    </div>
    <Badge variant={subscription.status === 'active' ? 'success' : 'warning'}>
      {subscription.status}
    </Badge>
  </div>

  <div className="mt-4 space-y-2 text-sm">
    <div className="flex justify-between">
      <span className="text-gray-500">Next billing date:</span>
      <span>{formatDate(subscription.nextBillingDate)}</span>
    </div>
    <div className="flex justify-between">
      <span className="text-gray-500">Payment method:</span>
      <span>•••• {subscription.paymentMethod.last4}</span>
    </div>
  </div>

  <div className="mt-6 flex gap-2">
    <Button variant="outline" size="sm">Change Plan</Button>
    <Button variant="ghost" size="sm" className="text-red-600">
      Cancel Subscription
    </Button>
  </div>
</div>
```

### Payment Plan Progress

**Installment Tracker:**
```tsx
<div className="border rounded-lg p-6">
  <div className="flex justify-between items-center mb-4">
    <h3 className="font-semibold">Payment Plan</h3>
    <span className="text-sm text-gray-500">
      {paidInstallments} of {totalInstallments} paid
    </span>
  </div>

  <div className="mb-4">
    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
      <div
        className="h-full bg-primary-500 transition-all"
        style={{ width: `${(paidInstallments / totalInstallments) * 100}%` }}
      />
    </div>
  </div>

  <div className="space-y-2">
    {installments.map((inst, i) => (
      <div key={i} className="flex justify-between text-sm">
        <span className="text-gray-600">
          {inst.status === 'paid' && <CheckIcon className="inline h-4 w-4 text-green-500" />}
          {inst.status === 'pending' && <ClockIcon className="inline h-4 w-4 text-gray-400" />}
          {inst.status === 'failed' && <XIcon className="inline h-4 w-4 text-red-500" />}
          {' '}Payment {i + 1}
        </span>
        <span>${inst.amount.toFixed(2)}</span>
        <span className="text-gray-500">
          {formatDate(inst.dueDate)}
        </span>
      </div>
    ))}
  </div>

  {earlyPayoffAvailable && (
    <Button variant="outline" className="mt-4 w-full">
      Pay Off Early (Save ${savings.toFixed(2)})
    </Button>
  )}
</div>
```

### Refund Modal

**Layout:**
```tsx
<Modal title="Process Refund" size="md">
  <form onSubmit={handleRefund}>
    <div className="space-y-4">
      <div>
        <label>Refund Amount</label>
        <div className="mt-1 relative">
          <input
            type="number"
            step="0.01"
            max={invoice.total}
            className="w-full"
          />
          <button
            type="button"
            onClick={() => setAmount(invoice.total)}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-primary-600"
          >
            Full Amount
          </button>
        </div>
      </div>

      <div>
        <label>Refund Reason</label>
        <Select options={refundReasons} />
      </div>

      <div>
        <label>Notes (optional)</label>
        <textarea rows={3} />
      </div>

      <Alert variant="info">
        Refund will be issued to the original payment method within 5-10 business days.
      </Alert>
    </div>

    <div className="mt-6 flex gap-2 justify-end">
      <Button variant="outline" onClick={onClose}>Cancel</Button>
      <Button type="submit" loading={loading}>
        Issue Refund
      </Button>
    </div>
  </form>
</Modal>
```

---

## Metrics Dashboard Patterns

### KPI Card

**Structure:**
```tsx
<div className="bg-white border rounded-lg p-6">
  <div className="flex items-center justify-between">
    <div>
      <div className="text-sm text-gray-500">{metric.name}</div>
      <div className="text-3xl font-bold mt-1">{metric.value}</div>
    </div>
    <div className={`p-3 rounded-full ${metric.iconBgColor}`}>
      <Icon className={`h-6 w-6 ${metric.iconColor}`} />
    </div>
  </div>

  <div className="mt-4 flex items-center gap-2">
    {metric.trend === 'up' ? (
      <ArrowUpIcon className="h-4 w-4 text-green-500" />
    ) : (
      <ArrowDownIcon className="h-4 w-4 text-red-500" />
    )}
    <span className={metric.trend === 'up' ? 'text-green-600' : 'text-red-600'}>
      {metric.change}%
    </span>
    <span className="text-sm text-gray-500">vs last period</span>
  </div>
</div>
```

### SLO Status Card

**Display:**
```tsx
<div className="bg-white border rounded-lg p-6">
  <div className="flex items-center justify-between mb-4">
    <h3 className="font-semibold">{slo.name}</h3>
    <Badge variant={slo.status === 'healthy' ? 'success' : 'danger'}>
      {slo.status}
    </Badge>
  </div>

  <div className="space-y-3">
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-500">Current</span>
        <span className="font-medium">{slo.current}%</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-gray-500">Target</span>
        <span className="font-medium">{slo.target}%</span>
      </div>
    </div>

    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-500">Error Budget</span>
        <span className={slo.errorBudgetRemaining > 0 ? 'text-green-600' : 'text-red-600'}>
          {slo.errorBudgetRemaining.toFixed(2)}%
        </span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${slo.errorBudgetRemaining > 10 ? 'bg-green-500' : 'bg-red-500'}`}
          style={{ width: `${Math.max(0, slo.errorBudgetRemaining)}%` }}
        />
      </div>
    </div>
  </div>

  <Button variant="ghost" size="sm" className="mt-4 w-full">
    View Details
  </Button>
</div>
```

### Time Series Chart

**Using Recharts:**
```tsx
<div className="bg-white border rounded-lg p-6">
  <div className="flex items-center justify-between mb-4">
    <h3 className="font-semibold">{chart.title}</h3>
    <Select
      value={timeRange}
      onChange={setTimeRange}
      options={[
        { value: 'hour', label: 'Last Hour' },
        { value: 'day', label: 'Last 24 Hours' },
        { value: 'week', label: 'Last 7 Days' },
        { value: 'month', label: 'Last 30 Days' },
      ]}
    />
  </div>

  <ResponsiveContainer width="100%" height={300}>
    <LineChart data={data}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis
        dataKey="timestamp"
        tickFormatter={(ts) => formatTime(ts)}
      />
      <YAxis />
      <Tooltip
        labelFormatter={(ts) => formatDateTime(ts)}
        formatter={(value) => [value.toFixed(2), chart.metric]}
      />
      <Line
        type="monotone"
        dataKey="value"
        stroke="#3b82f6"
        strokeWidth={2}
        dot={false}
      />
      <ReferenceLine
        y={chart.target}
        stroke="#10b981"
        strokeDasharray="3 3"
        label="Target"
      />
    </LineChart>
  </ResponsiveContainer>
</div>
```

### Metrics Table

**Display:**
```tsx
<div className="bg-white border rounded-lg overflow-hidden">
  <table className="min-w-full divide-y divide-gray-200">
    <thead className="bg-gray-50">
      <tr>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
          Metric
        </th>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
          Current
        </th>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
          Target
        </th>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
          Status
        </th>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
          Trend
        </th>
      </tr>
    </thead>
    <tbody className="bg-white divide-y divide-gray-200">
      {metrics.map(metric => (
        <tr key={metric.id} className="hover:bg-gray-50">
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="font-medium text-gray-900">{metric.name}</div>
            <div className="text-sm text-gray-500">{metric.description}</div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="text-sm font-medium">{metric.current}</div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="text-sm text-gray-500">{metric.target}</div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <Badge variant={metric.status === 'healthy' ? 'success' : 'danger'}>
              {metric.status}
            </Badge>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <TrendIndicator value={metric.trend} />
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

---

## Integration Settings Patterns

### Integration Card

**Display:**
```tsx
<div className="border rounded-lg p-6">
  <div className="flex items-start gap-4">
    <img
      src={integration.logo}
      alt={integration.name}
      className="h-12 w-12 rounded"
    />
    <div className="flex-1">
      <div className="flex items-center gap-2">
        <h3 className="font-semibold">{integration.name}</h3>
        {integration.connected && (
          <Badge variant="success">
            <CheckIcon className="h-3 w-3 mr-1" />
            Connected
          </Badge>
        )}
      </div>
      <p className="text-sm text-gray-500 mt-1">
        {integration.description}
      </p>
    </div>
  </div>

  {integration.connected ? (
    <div className="mt-4 space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-gray-500">Connected as:</span>
        <span className="font-medium">{integration.accountName}</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-gray-500">Last synced:</span>
        <span className="font-medium">{formatRelativeTime(integration.lastSync)}</span>
      </div>
    </div>
  ) : (
    <p className="mt-4 text-sm text-gray-500">
      Connect to {integration.name} to sync data automatically.
    </p>
  )}

  <div className="mt-6 flex gap-2">
    {integration.connected ? (
      <>
        <Button variant="outline" size="sm" onClick={() => syncNow(integration.id)}>
          <RefreshIcon className="h-4 w-4 mr-1" />
          Sync Now
        </Button>
        <Button variant="outline" size="sm" onClick={() => openSettings(integration.id)}>
          <CogIcon className="h-4 w-4 mr-1" />
          Settings
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-red-600"
          onClick={() => disconnect(integration.id)}
        >
          Disconnect
        </Button>
      </>
    ) : (
      <Button onClick={() => connect(integration.id)}>
        Connect {integration.name}
        </Button>
    )}
  </div>
</div>
```

### OAuth Connection Flow

**Loading State:**
```tsx
<Modal title={`Connecting to ${integration.name}`} size="sm">
  <div className="text-center py-8">
    <Spinner className="h-12 w-12 mx-auto text-primary-500" />
    <p className="mt-4 text-gray-600">
      Please complete the authorization in the popup window...
    </p>
  </div>
</Modal>
```

**Success State:**
```tsx
<Alert variant="success" className="mb-4">
  <CheckCircleIcon className="h-5 w-5" />
  Successfully connected to {integration.name}
</Alert>
```

### Sync Status Indicator

**Display:**
```tsx
<div className="flex items-center gap-2">
  {syncStatus === 'syncing' && (
    <>
      <Spinner className="h-4 w-4 text-primary-500" />
      <span className="text-sm text-gray-600">Syncing...</span>
    </>
  )}
  {syncStatus === 'success' && (
    <>
      <CheckCircleIcon className="h-4 w-4 text-green-500" />
      <span className="text-sm text-gray-600">
        Synced {formatRelativeTime(lastSync)}
      </span>
    </>
  )}
  {syncStatus === 'error' && (
    <>
      <XCircleIcon className="h-4 w-4 text-red-500" />
      <span className="text-sm text-red-600">Sync failed</span>
    </>
  )}
</div>
```

### Webhook Configuration

**Display:**
```tsx
<div className="bg-white border rounded-lg p-6">
  <h3 className="font-semibold mb-4">Webhook Settings</h3>

  <div className="space-y-4">
    <div>
      <label className="text-sm font-medium">Webhook URL</label>
      <div className="mt-1 flex gap-2">
        <input
          type="text"
          value={webhookUrl}
          readOnly
          className="flex-1 bg-gray-50"
        />
        <Button variant="outline" size="sm" onClick={copyUrl}>
          Copy
        </Button>
      </div>
    </div>

    <div>
      <label className="text-sm font-medium mb-2 block">Events</label>
      <div className="space-y-2">
        {events.map(event => (
          <label key={event.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={event.enabled}
              onChange={() => toggleEvent(event.id)}
            />
            <span className="text-sm">{event.name}</span>
          </label>
        ))}
      </div>
    </div>
  </div>
</div>
```

---

## Common Components

### Loading States

**Spinner:**
```tsx
<svg className="animate-spin h-5 w-5 text-primary-500" viewBox="0 0 24 24">
  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
</svg>
```

**Skeleton:**
```tsx
<div className="animate-pulse space-y-4">
  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
</div>
```

### Empty States

**Generic:**
```tsx
<div className="text-center py-12">
  <Icon className="h-12 w-12 mx-auto text-gray-400" />
  <h3 className="mt-4 font-semibold text-gray-900">{title}</h3>
  <p className="mt-2 text-sm text-gray-500">{description}</p>
  {action && (
    <Button className="mt-6">{action}</Button>
  )}
</div>
```

### Status Badges

**Variants:**
```tsx
// Success (green)
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
  Active
</span>

// Warning (yellow)
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
  Pending
</span>

// Danger (red)
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
  Failed
</span>

// Info (blue)
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
  Processing
</span>
```

---

## Best Practices

### Accessibility
- All interactive elements keyboard accessible
- ARIA labels on icons
- Focus visible states
- Screen reader announcements for dynamic content

### Performance
- Lazy load heavy components
- Debounce search input (300ms)
- Virtual scrolling for large lists
- Memoize expensive calculations

### Error Handling
- Show user-friendly error messages
- Provide actionable next steps
- Log errors for debugging
- Graceful degradation

### Responsive Design
- Mobile-first approach
- Touch-friendly tap targets (min 44x44px)
- Collapsible sections on mobile
- Horizontal scrolling for tables

---

**Last Updated:** October 14, 2025
**Status:** Production Ready
