import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';

/**
 * Card Component
 * Glassmorphic card container with customizable variants
 */
interface CardProps {
  variant?: 'default' | 'glass' | 'elevated' | 'bordered';
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  className?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  hoverable?: boolean;
}

const Card: React.FC<CardProps> = ({
  variant = 'default',
  padding = 'md',
  children,
  className = '',
  header,
  footer,
  hoverable = false,
}) => {
  const variantClasses = {
    default: 'bg-white/5 border border-white/10',
    glass: 'glass',
    elevated: 'bg-white/10 shadow-xl',
    bordered: 'bg-transparent border-2 border-white/20',
  };

  const paddingClasses = {
    none: '',
    sm: 'p-3',
    md: 'p-6',
    lg: 'p-8',
    xl: 'p-12',
  };

  const hoverClasses = hoverable
    ? 'transition-transform hover:scale-[1.02] cursor-pointer'
    : '';

  return (
    <div
      className={`
        rounded-xl ${variantClasses[variant]} ${hoverClasses} ${className}
      `}
      role="article"
    >
      {header && (
        <div className={`${padding !== 'none' ? 'px-6 pt-6 pb-4' : ''} border-b border-white/10`}>
          {header}
        </div>
      )}

      <div className={paddingClasses[padding]}>
        {children}
      </div>

      {footer && (
        <div className={`${padding !== 'none' ? 'px-6 pb-6 pt-4' : ''} border-t border-white/10`}>
          {footer}
        </div>
      )}
    </div>
  );
};

const meta: Meta<typeof Card> = {
  title: 'Components/Card',
  component: Card,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'A versatile card component with glassmorphic styling, multiple variants, and optional header/footer sections. Perfect for displaying grouped content.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'glass', 'elevated', 'bordered'],
      description: 'Visual style variant of the card',
    },
    padding: {
      control: 'select',
      options: ['none', 'sm', 'md', 'lg', 'xl'],
      description: 'Internal padding size',
    },
    hoverable: {
      control: 'boolean',
      description: 'Whether the card scales on hover',
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: '400px', maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Card>;

// Basic cards
export const Default: Story = {
  args: {
    children: (
      <>
        <h3 className="text-xl font-semibold text-white mb-2">Default Card</h3>
        <p className="text-white/70">
          This is a default card with standard styling and padding.
        </p>
      </>
    ),
  },
};

export const Glass: Story = {
  args: {
    variant: 'glass',
    children: (
      <>
        <h3 className="text-xl font-semibold text-white mb-2">Glass Card</h3>
        <p className="text-white/70">
          This card uses the glassmorphic effect with backdrop blur.
        </p>
      </>
    ),
  },
};

export const Elevated: Story = {
  args: {
    variant: 'elevated',
    children: (
      <>
        <h3 className="text-xl font-semibold text-white mb-2">Elevated Card</h3>
        <p className="text-white/70">
          This card has elevation with a shadow effect.
        </p>
      </>
    ),
  },
};

export const Bordered: Story = {
  args: {
    variant: 'bordered',
    children: (
      <>
        <h3 className="text-xl font-semibold text-white mb-2">Bordered Card</h3>
        <p className="text-white/70">
          This card has a prominent border with transparent background.
        </p>
      </>
    ),
  },
};

// With header and footer
export const WithHeader: Story = {
  args: {
    header: (
      <h3 className="text-xl font-semibold text-white">Card with Header</h3>
    ),
    children: (
      <p className="text-white/70">
        This card includes a header section separated by a border.
      </p>
    ),
  },
};

export const WithFooter: Story = {
  args: {
    children: (
      <p className="text-white/70">
        This card includes a footer section with actions.
      </p>
    ),
    footer: (
      <div className="flex gap-2">
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm">
          Save
        </button>
        <button className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition text-sm">
          Cancel
        </button>
      </div>
    ),
  },
};

export const WithHeaderAndFooter: Story = {
  args: {
    variant: 'glass',
    header: (
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-white">Complete Card</h3>
        <span className="text-sm text-white/60">2 hours ago</span>
      </div>
    ),
    children: (
      <>
        <p className="text-white/70 mb-4">
          This is a complete card example with both header and footer sections.
        </p>
        <div className="flex gap-2 flex-wrap">
          <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded text-xs">Tag 1</span>
          <span className="px-2 py-1 bg-green-500/20 text-green-300 rounded text-xs">Tag 2</span>
        </div>
      </>
    ),
    footer: (
      <div className="flex items-center justify-between">
        <div className="flex gap-3 text-sm text-white/60">
          <span>👍 24</span>
          <span>💬 8</span>
          <span>🔗 Share</span>
        </div>
        <button className="text-blue-400 hover:text-blue-300 text-sm transition">
          View Details →
        </button>
      </div>
    ),
  },
};

// Padding variations
export const NoPadding: Story = {
  args: {
    padding: 'none',
    children: (
      <img
        src="https://via.placeholder.com/400x200"
        alt="Placeholder"
        className="w-full rounded-xl"
      />
    ),
  },
};

export const SmallPadding: Story = {
  args: {
    padding: 'sm',
    children: (
      <p className="text-white/70 text-sm">Small padding card</p>
    ),
  },
};

export const LargePadding: Story = {
  args: {
    padding: 'lg',
    children: (
      <p className="text-white/70">Large padding card</p>
    ),
  },
};

// Interactive
export const Hoverable: Story = {
  args: {
    variant: 'glass',
    hoverable: true,
    children: (
      <>
        <h3 className="text-xl font-semibold text-white mb-2">Hover Me!</h3>
        <p className="text-white/70">
          This card scales slightly when you hover over it.
        </p>
      </>
    ),
  },
};

// Real-world examples
export const ServiceCard: Story = {
  render: () => (
    <Card variant="glass" hoverable>
      <div className="text-4xl mb-4">❄️</div>
      <h3 className="text-xl font-semibold text-white mb-2">Air Conditioning</h3>
      <p className="text-white/70 mb-4">
        Professional AC installation, repair, and maintenance services for residential and commercial properties.
      </p>
      <button className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition">
        Learn More
      </button>
    </Card>
  ),
};

export const StatsCard: Story = {
  render: () => (
    <Card variant="elevated">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-white/60 text-sm mb-1">Total Appointments</p>
          <h3 className="text-3xl font-bold text-white">247</h3>
        </div>
        <div className="p-3 bg-green-500/20 rounded-lg">
          <span className="text-2xl">📅</span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-green-400">↑ 12%</span>
        <span className="text-white/60">from last month</span>
      </div>
    </Card>
  ),
};

export const UserProfileCard: Story = {
  render: () => (
    <Card
      variant="glass"
      header={
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-green-500 flex items-center justify-center text-white font-bold">
            JD
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">John Doe</h3>
            <p className="text-sm text-white/60">Technician</p>
          </div>
        </div>
      }
      footer={
        <div className="flex gap-2">
          <button className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm">
            Message
          </button>
          <button className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition text-sm">
            View Profile
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-white/60">Email:</span>
          <span className="text-white">john@example.com</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-white/60">Phone:</span>
          <span className="text-white">(555) 123-4567</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-white/60">Status:</span>
          <span className="px-2 py-1 bg-green-500/20 text-green-300 rounded text-xs">Active</span>
        </div>
      </div>
    </Card>
  ),
};

// Grid showcase
export const CardGrid: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
      <Card variant="glass">
        <h3 className="text-lg font-semibold text-white mb-2">Card 1</h3>
        <p className="text-white/70 text-sm">Grid layout example</p>
      </Card>
      <Card variant="glass">
        <h3 className="text-lg font-semibold text-white mb-2">Card 2</h3>
        <p className="text-white/70 text-sm">Grid layout example</p>
      </Card>
      <Card variant="glass">
        <h3 className="text-lg font-semibold text-white mb-2">Card 3</h3>
        <p className="text-white/70 text-sm">Grid layout example</p>
      </Card>
      <Card variant="glass">
        <h3 className="text-lg font-semibold text-white mb-2">Card 4</h3>
        <p className="text-white/70 text-sm">Grid layout example</p>
      </Card>
    </div>
  ),
};
