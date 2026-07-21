import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/manrope';
import './styles.css';

const forms = document.querySelectorAll('[data-signup-form]');

const setFormState = (form, state, message) => {
  const status = form.querySelector('[data-form-status]');
  const button = form.querySelector('button[type="submit"]');

  form.dataset.state = state;
  status.textContent = message;
  button.disabled = state === 'loading' || state === 'success';
};

forms.forEach((form) => {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = form.elements.email;
    const consent = form.elements.consent;
    const company = form.elements.company;

    if (!email.validity.valid) {
      setFormState(form, 'error', 'Drop in a valid email first.');
      email.focus();
      return;
    }

    if (!consent.checked) {
      setFormState(form, 'error', 'Please confirm you want the weekly note.');
      consent.focus();
      return;
    }

    setFormState(form, 'loading', 'Adding you to the list…');

    try {
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.value.trim(),
          consent: consent.checked,
          company: company.value,
          source: 'kadehinkle.com',
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.error || 'Could not subscribe right now.');
      }

      setFormState(
        form,
        'success',
        payload.alreadySubscribed ? 'You’re already on the list ✓' : 'You’re in. Next play coming your way ✓',
      );
      email.disabled = true;
      consent.disabled = true;
    } catch (error) {
      setFormState(form, 'error', error.message || 'Could not subscribe right now. Try again shortly.');
    }
  });
});

const revealItems = document.querySelectorAll('[data-reveal]');

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

