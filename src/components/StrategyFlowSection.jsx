import { useEffect, useRef, useState } from 'react';
import { STRATEGY_STEPS } from '../strategySteps';
import './StrategyFlowSection.css';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function StrategyFlowSection() {
  const [activeStepId, setActiveStepId] = useState(STRATEGY_STEPS[0]?.id);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [interestOpen, setInterestOpen] = useState(false);
  const [selectedStepId, setSelectedStepId] = useState(null);
  const [formValues, setFormValues] = useState({ name: '', email: '' });
  const [formState, setFormState] = useState({
    isSubmitting: false,
    status: 'idle', // 'idle' | 'success' | 'error'
    message: '',
  });
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const rect = container.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const totalScrollable = rect.height - viewportHeight;

      if (totalScrollable <= 0) {
        setScrollProgress(0);
        return;
      }

      const distanceScrolled = clamp(-rect.top, 0, totalScrollable);
      const ratio = distanceScrolled / totalScrollable;
      setScrollProgress(Number.isFinite(ratio) ? ratio : 0);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  useEffect(() => {
    const observers = [];

    STRATEGY_STEPS.forEach((step) => {
      const el = document.querySelector(`[data-step-id="${step.id}"]`);
      if (!el) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveStepId(step.id);
            }
          });
        },
        {
          root: null,
          threshold: 0.45,
        }
      );

      observer.observe(el);
      observers.push(observer);
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
  }, []);

  const activeIndex = STRATEGY_STEPS.findIndex((s) => s.id === activeStepId);
  const perStepProgress = 1 / STRATEGY_STEPS.length;
  const animatedOrbScale = 0.9 + scrollProgress * 0.4;
  const selectedStep = STRATEGY_STEPS.find((s) => s.id === selectedStepId);

  const openInterest = (stepId) => {
    setSelectedStepId(stepId);
    setInterestOpen(true);
    setFormState({ isSubmitting: false, status: 'idle', message: '' });
  };

  const closeInterest = () => {
    setInterestOpen(false);
    setFormValues({ name: '', email: '' });
    setFormState({ isSubmitting: false, status: 'idle', message: '' });
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedStep) return;

    const trimmedName = formValues.name.trim();
    const trimmedEmail = formValues.email.trim();

    if (!trimmedName || !trimmedEmail) {
      setFormState({
        isSubmitting: false,
        status: 'error',
        message: 'Please add your name and a work email.',
      });
      return;
    }

    setFormState({ isSubmitting: true, status: 'idle', message: '' });

    try {
      const response = await fetch('http://localhost:4000/api/interest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          stepId: selectedStep.id,
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Unable to record your interest right now.');
      }

      setFormState({
        isSubmitting: false,
        status: 'success',
        message: 'Got it. We’ll follow up on this part of the strategy.',
      });
    } catch (error) {
      setFormState({
        isSubmitting: false,
        status: 'error',
        message: error.message || 'Something went wrong. Please try again.',
      });
    }
  };

  return (
    <section
      ref={containerRef}
      className="strategy-flow"
      aria-label="How SniperThink works - interactive strategy flow"
    >
      <div className="strategy-flow-shell">
        <header className="strategy-flow-header">
          <p className="strategy-eyebrow">Strategy Engine</p>
          <h1 className="strategy-title">How SniperThink turns noisy data into sharp strategy.</h1>
          <p className="strategy-subtitle">
            Scroll through the flow to see how signals, modeling, and orchestration compound into
            a repeatable portfolio strategy.
          </p>
        </header>

        <div className="strategy-layout">
          <aside className="strategy-sidebar" aria-label="Strategy steps and progress">
            <div className="strategy-progress-rail">
              <div
                className="strategy-progress-fill"
                style={{ transform: `scaleY(${0.15 + scrollProgress * 0.85})` }}
              />
              <div className="strategy-progress-orb-wrapper">
                <div
                  className="strategy-progress-orb"
                  style={{
                    transform: `translateY(${scrollProgress * 100}%) scale(${animatedOrbScale})`,
                    boxShadow: `0 0 0 1px rgba(91, 141, 239, ${0.3 + scrollProgress * 0.4})`,
                  }}
                />
              </div>
            </div>
            <ol className="strategy-step-list">
              {STRATEGY_STEPS.map((step, index) => {
                const isActive = step.id === activeStepId;
                const hasPassed = index < activeIndex;
                return (
                  <li
                    key={step.id}
                    className={[
                      'strategy-step-pill',
                      isActive ? 'strategy-step-pill--active' : '',
                      hasPassed ? 'strategy-step-pill--done' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      borderColor: isActive ? step.accentColor : undefined,
                    }}
                    onMouseEnter={() => setActiveStepId(step.id)}
                  >
                    <span className="step-index">{String(index + 1).padStart(2, '0')}</span>
                    <div className="step-copy">
                      <span className="step-label">{step.label}</span>
                      <span className="step-title">{step.title}</span>
                    </div>
                    <span
                      className="step-dot"
                      style={{ background: hasPassed || isActive ? step.accentColor : '#202636' }}
                    />
                  </li>
                );
              })}
            </ol>
            <div className="strategy-progress-meta" aria-hidden="true">
              <span>
                {activeIndex + 1}/{STRATEGY_STEPS.length}
              </span>
              <span>Scroll to explore</span>
            </div>
          </aside>

          <div className="strategy-cards">
            {STRATEGY_STEPS.map((step, index) => {
              const isActive = step.id === activeStepId;
              const stepStart = index * perStepProgress;
              const stepEnd = stepStart + perStepProgress;
              const localProgressRaw =
                (scrollProgress - stepStart) / Math.max(stepEnd - stepStart, 0.0001);
              const localProgress = clamp(localProgressRaw, 0, 1);

              const translateY = 40 - localProgress * 40;
              const opacity = 0.2 + localProgress * 0.8;
              const scale = 0.94 + localProgress * 0.06;
              const blur = 8 - localProgress * 8;

              return (
                <article
                  key={step.id}
                  data-step-id={step.id}
                  className={[
                    'strategy-card',
                    isActive ? 'strategy-card--active' : '',
                    index === activeIndex - 1 ? 'strategy-card--above' : '',
                    index === activeIndex + 1 ? 'strategy-card--below' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    '--accent-color': step.accentColor,
                    transform: `translateY(${translateY}px) scale(${scale})`,
                    opacity,
                    filter: `blur(${blur}px)`,
                  }}
                >
                  <div className="card-header">
                    <span className="card-eyebrow">{step.eyebrow}</span>
                    <h2 className="card-title">{step.title}</h2>
                  </div>
                  <p className="card-body">{step.description}</p>
                  <ul className="card-highlights">
                    {step.highlightPoints.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>

                  <footer className="card-footer">
                    <span className="card-sublabel">Optimize for this part of the flow</span>
                    <button
                      className="interest-button"
                      type="button"
                      data-step-id={step.id}
                      aria-label={`I'm interested in ${step.title}`}
                      onClick={() => openInterest(step.id)}
                    >
                      I&apos;m Interested
                    </button>
                  </footer>

                  <div className="card-orbit" aria-hidden="true">
                    <div className="orbit-ring orbit-ring--outer" />
                    <div
                      className="orbit-ring orbit-ring--inner"
                      style={{
                        transform: `scale(${1 + localProgress * 0.18}) rotate(${
                          8 + localProgress * 16
                        }deg)`,
                      }}
                    />
                    <div
                      className="orbit-dot"
                      style={{
                        transform: `rotate(${localProgress * 200}deg) translateX(40%)`,
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {interestOpen && selectedStep && (
          <div
            className="interest-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="interest-title"
          >
            <div className="interest-dialog">
              <header className="interest-header">
                <p className="interest-eyebrow">Signal your interest</p>
                <h2 id="interest-title" className="interest-title">
                  I&apos;m interested in{' '}
                  <span style={{ color: selectedStep.accentColor }}>{selectedStep.title}</span>
                </h2>
                <p className="interest-subtitle">
                  Share a few details and we&apos;ll show you how this step would plug into your
                  current stack.
                </p>
              </header>

              <form className="interest-form" onSubmit={handleSubmit}>
                <div className="interest-grid">
                  <label className="field">
                    <span className="field-label">Name</span>
                    <input
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Alex Operator"
                      value={formValues.name}
                      onChange={handleFieldChange}
                      disabled={formState.isSubmitting}
                      required
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Work email</span>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="alex@company.com"
                      value={formValues.email}
                      onChange={handleFieldChange}
                      disabled={formState.isSubmitting}
                      required
                    />
                  </label>
                </div>

                <div className="interest-meta">
                  <p className="interest-chip">
                    Selected step:{' '}
                    <span style={{ color: selectedStep.accentColor }}>{selectedStep.label}</span>
                  </p>
                  {formState.status === 'success' && (
                    <p className="interest-message interest-message--success">
                      {formState.message}
                    </p>
                  )}
                  {formState.status === 'error' && (
                    <p className="interest-message interest-message--error">
                      {formState.message}
                    </p>
                  )}
                </div>

                <div className="interest-actions">
                  <button
                    type="button"
                    className="interest-secondary"
                    onClick={closeInterest}
                    disabled={formState.isSubmitting}
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="interest-primary"
                    disabled={formState.isSubmitting}
                  >
                    {formState.isSubmitting ? 'Sending…' : 'Send my interest'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

