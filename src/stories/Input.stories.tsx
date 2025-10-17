import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';

/**
 * Input Component
 * Accessible form input with multiple variants and states
 */
interface InputProps {
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  placeholder?: string;
  value?: string;
  disabled?: boolean;
  error?: string;
  required?: boolean;
  helperText?: string;
  id?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const Input: React.FC<InputProps> = ({
  label,
  type = 'text',
  placeholder,
  value,
  disabled = false,
  error,
  required = false,
  helperText,
  id,
  onChange,
}) => {
  const inputId = id || `input-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className="w-full">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-white mb-2"
      >
        {label}
        {required && <span className="text-red-400 ml-1" aria-label="required">*</span>}
      </label>

      <input
        id={inputId}
        type={type}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        required={required}
        onChange={onChange}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={
          error ? errorId : helperText ? helperId : undefined
        }
        className={`
          w-full px-4 py-2.5 rounded-xl text-base
          bg-white/5 border transition-all
          ${error
            ? 'border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-500/20'
            : 'border-white/10 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
          }
          text-white placeholder:text-white/40
          disabled:opacity-50 disabled:cursor-not-allowed
          focus:outline-none
        `}
      />

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-sm text-red-400 mt-2 flex items-center gap-1"
        >
          <span aria-hidden="true">⚠️</span>
          {error}
        </p>
      )}

      {helperText && !error && (
        <p
          id={helperId}
          className="text-sm text-white/60 mt-2"
        >
          {helperText}
        </p>
      )}
    </div>
  );
};

const meta: Meta<typeof Input> = {
  title: 'Components/Input',
  component: Input,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'An accessible form input component with error states, helper text, and full WCAG 2.2 compliance. Supports various input types and includes proper ARIA attributes.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'tel', 'url'],
      description: 'Input type',
    },
    label: {
      control: 'text',
      description: 'Input label',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the input is disabled',
    },
    required: {
      control: 'boolean',
      description: 'Whether the input is required',
    },
    error: {
      control: 'text',
      description: 'Error message',
    },
    helperText: {
      control: 'text',
      description: 'Helper text shown below input',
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
type Story = StoryObj<typeof Input>;

// Default input
export const Default: Story = {
  args: {
    label: 'Email Address',
    type: 'email',
    placeholder: 'Enter your email',
  },
};

export const WithValue: Story = {
  args: {
    label: 'Username',
    type: 'text',
    value: 'johndoe',
    placeholder: 'Enter username',
  },
};

export const Required: Story = {
  args: {
    label: 'Password',
    type: 'password',
    required: true,
    placeholder: 'Enter password',
  },
};

export const WithHelperText: Story = {
  args: {
    label: 'Phone Number',
    type: 'tel',
    placeholder: '(555) 123-4567',
    helperText: 'Include area code',
  },
};

export const WithError: Story = {
  args: {
    label: 'Email Address',
    type: 'email',
    value: 'invalid-email',
    error: 'Please enter a valid email address',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Disabled Input',
    type: 'text',
    value: 'Cannot edit this',
    disabled: true,
  },
};

// Input types showcase
export const TextInput: Story = {
  args: {
    label: 'Full Name',
    type: 'text',
    placeholder: 'John Doe',
  },
};

export const EmailInput: Story = {
  args: {
    label: 'Email',
    type: 'email',
    placeholder: 'john@example.com',
  },
};

export const PasswordInput: Story = {
  args: {
    label: 'Password',
    type: 'password',
    placeholder: '••••••••',
  },
};

export const NumberInput: Story = {
  args: {
    label: 'Age',
    type: 'number',
    placeholder: '25',
  },
};

export const TelephoneInput: Story = {
  args: {
    label: 'Phone',
    type: 'tel',
    placeholder: '(555) 123-4567',
  },
};

export const URLInput: Story = {
  args: {
    label: 'Website',
    type: 'url',
    placeholder: 'https://example.com',
  },
};

// Form example
export const FormExample: Story = {
  render: () => (
    <div className="flex flex-col gap-6 w-full max-w-md">
      <Input
        label="Email Address"
        type="email"
        placeholder="Enter your email"
        required
      />
      <Input
        label="Password"
        type="password"
        placeholder="Enter password"
        required
        helperText="Must be at least 8 characters"
      />
      <Input
        label="Confirm Password"
        type="password"
        placeholder="Confirm password"
        required
      />
      <button className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition">
        Create Account
      </button>
    </div>
  ),
};
