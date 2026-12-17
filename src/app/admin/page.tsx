'use client';

import { useState, type FormEvent } from 'react';
import { RoleGuard } from '@/components/role-guard';
import {
  ApiError,
  createOperator,
  type ApiUser,
  type CreateOperatorInput,
} from '@/lib/api-client';

const emptyForm: CreateOperatorInput = {
  name: '',
  email: '',
  password: '',
  phone: '',
};

function AdminPanel({ user }: { user: ApiUser }) {
  const [form, setForm] = useState<CreateOperatorInput>(emptyForm);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(field: keyof CreateOperatorInput, value: string): void {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setIsSubmitting(true);

    try {
      const { user: created } = await createOperator({
        name: form.name,
        email: form.email,
        password: form.password,
        ...(form.phone ? { phone: form.phone } : {}),
      });
      setMessage(`Created ${created.role} account ${created.authUserId}`);
      setForm(emptyForm);
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? `${cause.code}: ${cause.message}`
          : 'Failed to create the operator',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="card">
      <h1>Admin</h1>
      <p className="muted">Signed in as {user.role}. Only ADMINs can create OPERATOR accounts.</p>

      <h2>Create an operator</h2>
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Name
          <input
            required
            value={form.name}
            onChange={(event) => updateField('name', event.target.value)}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            required
            value={form.email}
            onChange={(event) => updateField('email', event.target.value)}
          />
        </label>
        <label>
          Temporary password
          <input
            type="password"
            minLength={8}
            required
            value={form.password}
            onChange={(event) => updateField('password', event.target.value)}
          />
        </label>
        <label>
          Phone (optional)
          <input
            value={form.phone ?? ''}
            onChange={(event) => updateField('phone', event.target.value)}
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        {message ? <p className="success">{message}</p> : null}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating…' : 'Create operator'}
        </button>
      </form>
    </section>
  );
}

export default function AdminPage() {
  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      {(user) => <AdminPanel user={user} />}
    </RoleGuard>
  );
}
