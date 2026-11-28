import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LineIcon } from '../Icons';
import { Arrow } from './LessonVisuals';
import s from './Learn.module.css';
import e from './BlockOneExercise.module.css';

export const exerciseRoute = '/learn?exercise=delivery-time';
const storageKey = 'simply-ai:block-1-delivery:v1';
const order = '[Distance (km), Planned stops, Expected traffic delay (min)]';
const shortOrder = '[Distance, Planned stops, Expected traffic delay]';
const records = [
  { id: 'A', values: [8, 3, 10], target: 42 },
  { id: 'B', values: [5, 2, 4], target: 25 },
  { id: 'C', values: [12, 4, 15], target: 61 },
  { id: 'D', values: [7, 1, 6], target: 31 },
];
const features = [
  { name: 'Planned route distance', description: 'How far the delivery is expected to travel.', feedback: 'Longer routes may take more time. We also know the planned distance before the delivery begins.' },
  { name: 'Number of planned stops', description: 'How many stops are planned along the route.', feedback: 'More stops may increase delivery time. We know the number of planned stops before the trip begins.' },
  { name: 'Expected traffic delay', description: 'An estimate, made before the trip, of how much extra time traffic might add.', feedback: "Traffic can slow down a delivery. An estimate of traffic delay before the trip can help us predict delivery time, even if the estimate isn't always accurate." },
  { name: 'Actual delivery time', description: 'How many minutes the delivery actually took, recorded after it finishes.', feedback: "This is the target we're trying to predict.\nFor a new delivery, we won't know the actual delivery time until the delivery is complete.\nWe cannot use the answer we're trying to predict as an input." },
  { name: 'Order ID', description: 'A unique number or code given to each order.', feedback: "An order ID helps us identify an order, but it usually tells us nothing about how long the delivery will take." },
];
type Attempt = { choice: number | null; checked: number | null; attempts: number; done: boolean };
type State = {
  version: 1; stage: number; unlocked: number; target: Attempt;
  features: number[]; review: number[] | null; part: number; partUnlocked: number;
  vector: (number | null)[]; selected: number | null; vectorFeedback: 'correct' | 'retry' | null; vectorAttempts: number; vectorDone: boolean;
  inconsistent: Attempt; rows: number; finalValues: string[]; finalVectorFeedback: 'correct' | 'retry' | null; finalVectorAttempts: number; finalVectorDone: boolean;
  finalTarget: Attempt; assisted: boolean;
};
const emptyAttempt = (): Attempt => ({ choice: null, checked: null, attempts: 0, done: false });
const initial = (): State => ({ version: 1, stage: 1, unlocked: 1, target: emptyAttempt(), features: [], review: null, part: 0, partUnlocked: 0, vector: [null, null, null], selected: null, vectorFeedback: null, vectorAttempts: 0, vectorDone: false, inconsistent: emptyAttempt(), rows: 0, finalValues: ['', '', ''], finalVectorFeedback: null, finalVectorAttempts: 0, finalVectorDone: false, finalTarget: emptyAttempt(), assisted: false });
const integer = (value: unknown, min: number, max: number) => Number.isInteger(value) && Number(value) >= min && Number(value) <= max;
function readState(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    const attempt = (value: Attempt) => value && [value.choice, value.checked].every(v => v === null || integer(v, 0, 2)) && integer(value.attempts, 0, 100000) && typeof value.done === 'boolean';
    const selections = (value: unknown) => Array.isArray(value) && value.every(v => integer(v, 0, 4)) && new Set(value).size === value.length;
    if (saved?.version === 1 && integer(saved.stage, 1, 5) && integer(saved.unlocked, saved.stage, 5) && attempt(saved.target) && attempt(saved.inconsistent) && attempt(saved.finalTarget)
      && selections(saved.features) && (saved.review === null || selections(saved.review)) && integer(saved.part, 0, 3) && integer(saved.partUnlocked, saved.part, 3)
      && Array.isArray(saved.vector) && saved.vector.length === 3 && saved.vector.every((v: unknown) => v === null || typeof v === 'number' && [8, 3, 10].includes(v)) && new Set(saved.vector.filter((v: unknown) => v !== null)).size === saved.vector.filter((v: unknown) => v !== null).length
      && (saved.selected === null || [8, 3, 10].includes(saved.selected)) && [saved.vectorFeedback, saved.finalVectorFeedback].every(v => [null, 'correct', 'retry'].includes(v))
      && [saved.vectorAttempts, saved.finalVectorAttempts].every(v => integer(v, 0, 100000)) && integer(saved.rows, 0, 4)
      && Array.isArray(saved.finalValues) && saved.finalValues.length === 3 && saved.finalValues.every((v: unknown) => typeof v === 'string' && v.length < 100)
      && [saved.vectorDone, saved.finalVectorDone, saved.assisted].every(v => typeof v === 'boolean')) return saved;
  } catch { /* Storage may be unavailable; the in-memory activity still works. */ }
  return initial();
}

function Feedback({ children }: { children: ReactNode }) {
  return <div className={e.feedback} role="status" aria-live="polite" aria-atomic="true">{children}</div>;
}
function Copy({ text }: { text: string }) { return <>{text.split('\n').map(line => <p key={line}>{['Correct!', 'Well done!', 'Exactly!'].includes(line) ? <strong>{line}</strong> : line}</p>)}</>; }

function Choice({ question, options, feedback, correct, value, onChange }: { question: string; options: string[]; feedback: ReactNode[]; correct: number; value: Attempt; onChange: (attempt: Attempt) => void }) {
  const id = useId();
  return <div>
    <fieldset className={e.choices} aria-describedby={value.checked !== null ? `${id}-feedback` : undefined}>
      <legend>{question}</legend>
      {options.map((option, index) => <label key={option}><input type="radio" name={id} checked={value.choice === index} onChange={() => onChange({ ...value, choice: index, checked: null, done: false })}/><span><b>{['A', 'B', 'C'][index]}.</b> {option}</span></label>)}
    </fieldset>
    <button className={e.action} type="button" disabled={value.choice === null} onClick={() => onChange({ ...value, checked: value.choice, attempts: value.attempts + 1, done: value.done || value.choice === correct })}>Check answer</button>
    <div id={`${id}-feedback`}><Feedback>{value.checked !== null && (typeof feedback[value.checked] === 'string' ? <Copy text={feedback[value.checked] as string}/> : feedback[value.checked])}</Feedback></div>
  </div>;
}

function DeliveryRecords() {
  return <>
    <table className={e.recordsTable}><caption>Illustrative records of completed deliveries</caption><thead><tr><th scope="col">Delivery</th><th scope="col">Distance</th><th scope="col">Planned stops</th><th scope="col">Expected traffic delay</th><th scope="col" className={e.target}>Actual delivery time</th></tr></thead><tbody>{records.map(record => <tr key={record.id}><th scope="row">{record.id}</th><td>{record.values[0]} km</td><td>{record.values[1]}</td><td>{record.values[2]} min</td><td className={e.target}>{record.target} min</td></tr>)}</tbody></table>
    <div className={e.mobileRecords}>{records.map(record => <section key={record.id}><h3>Delivery {record.id}</h3><dl><div><dt>Distance</dt><dd>{record.values[0]} km</dd></div><div><dt>Planned stops</dt><dd>{record.values[1]}</dd></div><div><dt>Expected traffic delay</dt><dd>{record.values[2]} min</dd></div><div className={e.target}><dt>Actual delivery time</dt><dd>{record.target} min</dd></div></dl></section>)}</div>
  </>;
}
function RecordReminder({ index }: { index: number }) {
  const record = records[index];
  return <aside className={e.reminder}><b>Delivery {record.id}</b><span>Distance: {record.values[0]} km</span><span>Planned stops: {record.values[1]}</span><span>Expected traffic delay: {record.values[2]} min</span></aside>;
}
function Order() { return <p className={e.order}><b>Our feature order</b><span>{order}</span></p>; }

export function ExerciseEntry() {
  return <aside className={e.entry}><div><b>Apply your Block 1 foundations</b><p>Work through a delivery-time problem using mathematics and data representation.</p></div><Link className={s.continueButton} to={exerciseRoute}>Start Block 1 exercise <Arrow/></Link></aside>;
}

export function BlockOneExercise() {
  const [state, setState] = useState<State>(readState);
  const [params, setParams] = useSearchParams();
  const rawStage = Number(params.get('stage') ?? state.stage);
  const stage = integer(rawStage, 1, 5) ? Math.min(rawStage, state.unlocked) : state.stage;
  const heading = useRef<HTMLHeadingElement>(null);
  const taskHeading = useRef<HTMLHeadingElement>(null);
  const previousStage = useRef(stage);
  const patch = (update: Partial<State>) => setState(previous => ({ ...previous, ...update }));

  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Keep using in-memory state. */ } }, [state]);
  useEffect(() => { if (state.stage !== stage) setState(previous => ({ ...previous, stage })); }, [stage, state.stage]);
  useLayoutEffect(() => {
    const target = previousStage.current === stage && stage === 3 ? taskHeading.current : heading.current;
    target?.focus({ preventScroll: true });
    if (target === taskHeading.current && target) target.scrollIntoView({ block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    previousStage.current = stage;
  }, [stage, state.part]);
  const go = (next: number, unlock = false) => {
    setState(previous => ({ ...previous, stage: next, unlocked: unlock ? Math.max(previous.unlocked, next) : previous.unlocked }));
    setParams({ exercise: 'delivery-time', stage: String(next) });
  };
  const goPart = (part: number) => patch({ part, partUnlocked: Math.max(state.partUnlocked, part) });
  const restart = () => { setState(initial()); setParams({ exercise: 'delivery-time', stage: '1' }); };
  const back = () => stage === 3 && state.part > 0 ? goPart(state.part - 1) : go(stage - 1);
  const action = (label: string, callback: () => void, disabled = false) => <button type="button" className={s.continueButton} onClick={callback} disabled={disabled}>{label}<Arrow/></button>;
  const footer = (label: string, callback: () => void, disabled = false) => <footer className={e.footer}>{stage === 1 ? <Link to="/learn?topic=data-representation&step=4" className={e.secondary}>Back to Block 1</Link> : <button className={e.secondary} type="button" onClick={back}>‹ Back</button>}{action(label, callback, disabled)}</footer>;
  const finalComplete = state.finalVectorDone && state.finalTarget.done;
  const finalHasRightValues = state.finalValues.map(Number).sort((a, b) => a - b).every((value, index) => value === [2, 6, 8][index]);
  const canOfferExplanation = state.finalVectorAttempts > 0 && state.finalTarget.attempts > 0 && (state.finalVectorAttempts >= 3 || state.finalTarget.attempts >= 3);
  const partNames = ['Delivery records', 'Build a vector', 'Check consistency', 'Build a dataset'];

  return <div className={e.exercise}>
    <p className={e.exerciseTitle}>From Reality to Data: A Delivery-Time Problem <span>5–8 minutes</span></p>
    <nav className={e.progress} aria-label="Application stages"><ol>{['Understand', 'Choose', 'Represent'].map((label, index) => <li key={label}><button type="button" disabled={state.unlocked < index + 1} aria-current={stage === index + 1 ? 'step' : undefined} onClick={() => go(index + 1)}><span>{String(index + 1).padStart(2, '0')}</span> {label}{state.unlocked > index + 1 && <small>Reviewed</small>}</button></li>)}</ol></nav>
    <p className={e.eyebrow}>{stage <= 3 ? `Stage ${stage} of 3` : stage === 4 ? 'Concluding step · Final check' : 'Block 1 · The bigger picture'}</p>
    <h1 ref={heading} tabIndex={-1}>{['How long will a delivery take?', 'What information should we use?', 'How do we organize this information?', 'One more delivery', "You've completed Block 1!"][stage - 1]}</h1>

    {stage === 1 && <>
      <p>When you place an order on a delivery app, it shows you how long your delivery might take.</p><p>Before the delivery begins, the app already knows some details about the delivery, but it doesn't know exactly how long it will take.</p>
      <p><strong>Our job is to choose useful information and organize it so a model can estimate the delivery time.</strong></p>
      <Choice question="What are we trying to predict?" options={['How far the delivery needs to travel.', 'How many stops the delivery has.', 'How many minutes the delivery will take.']} correct={2} value={state.target} onChange={target => patch({ target })} feedback={[
        "Distance may help us estimate delivery time, but it isn't what we're trying to predict.\nWe're trying to predict how many minutes the delivery will take.",
        "The number of stops may help us estimate delivery time, but it isn't our target.\nWe're trying to predict how long the delivery will take.",
        "Correct!\nWe want to predict how many minutes the delivery will take.\nThis is our target.",
      ]}/>
      {state.target.done && <p className={e.transition}>Now let's decide what information could help us make that prediction.</p>}
      {footer('Continue', () => go(2, true), !state.target.done)}
    </>}

    {stage === 2 && <>
      <p>To estimate delivery time, we need to choose the right information.</p><p>Before choosing a feature, ask yourself two questions:</p>
      <div className={e.principles}><p><b>Relevance:</b> Could this information help us estimate delivery time?</p><p><b>Availability:</b> Would we know this information before the delivery begins?</p></div>
      <p>Not every detail about a delivery is useful for predicting how long it will take.</p>
      <fieldset className={e.features}><legend>Which details would you choose as features?</legend><p>Select all the options you think we should use.</p><div className={e.featureGrid}>{features.map((feature, index) => <label key={feature.name}><input type="checkbox" checked={state.features.includes(index)} onChange={() => patch({ features: state.features.includes(index) ? state.features.filter(value => value !== index) : [...state.features, index], review: null })}/><span><strong>{feature.name}</strong><small>{feature.description}</small><em>{state.features.includes(index) ? 'Selected' : 'Not selected'}</em></span></label>)}</div></fieldset>
      <p aria-live="polite">{state.features.length} of 5 options selected</p>
      <button type="button" className={e.action} onClick={() => patch({ review: [...state.features] })}>Review my choices</button>
      <Feedback>{state.review !== null && <p>Your choices are ready to review below. You can reconsider them before continuing.</p>}</Feedback>
      {state.review !== null && <div className={e.review}>
        <h2>Review your choices</h2>{features.map((feature, index) => <section key={feature.name}><h3>{feature.name}</h3><b className={index < 3 ? e.useful : e.target}>{index < 3 ? state.review!.includes(index) ? 'Selected · Potentially useful' : 'Not selected · Potentially useful' : state.review!.includes(index) ? 'Selected · Reconsider this choice' : index === 3 ? 'Not selected · Not an input' : 'Not selected · Not used as a feature'}</b><Copy text={feature.feedback}/></section>)}
        <h2>Let's bring our choices together.</h2><p>For this problem, we'll use three features:</p><ol><li>Planned route distance</li><li>Number of planned stops</li><li>Expected traffic delay</li></ol>
        <p>All three could help us estimate delivery time, and we can know or estimate them before the delivery begins.</p><p><strong>The actual delivery time is our target, not an input.</strong></p><p>Other details, such as weather or vehicle type, could also be useful.</p>
        <div className={e.transition}><p>We now know what information to use.</p><p><strong>How do we organize this information so a model can work with it?</strong></p></div>
      </div>}
      {footer('Continue to Representation', () => go(3, true), state.review === null)}
    </>}

    {stage === 3 && <>
      <p>Remember how we represented a house using a vector like <strong>[1200, 3, 8]</strong>?</p><p>We can do the same for deliveries.</p><p>We have chosen three features. Let's put them in a fixed order.</p><Order/>
      <p>Each position has a specific meaning. We must follow the same order for every delivery.</p>
      <nav className={e.parts} aria-label="Representation tasks">{partNames.map((name, index) => <button type="button" key={name} disabled={index > state.partUnlocked} aria-current={state.part === index ? 'step' : undefined} onClick={() => goPart(index)}>{String.fromCharCode(65 + index)}. {name}</button>)}</nav>
      {state.part === 0 && <section className={e.workspace}>
        <h2 ref={taskHeading} tabIndex={-1}>Look at the delivery records</h2><p>Here are four deliveries that have already been completed.</p><DeliveryRecords/>
        <p>For each delivery, we have the details known or estimated before the trip and the actual time recorded after it.</p><p>Let's organize the features and keep the target separate.</p>
        {footer('Build a feature vector', () => goPart(1))}
      </section>}
      {state.part === 1 && <section className={e.workspace}>
        <h2 ref={taskHeading} tabIndex={-1}>Build a vector for Delivery A</h2><p>Let's use the information from Delivery A to create a feature vector.</p><RecordReminder index={0}/>
        <p><strong>{shortOrder}</strong></p><p>Choose a number, then choose where it belongs.</p><p>To remove a number, first make sure no number is selected. Then select the position you want to clear.</p>
        <div className={e.chips} role="group" aria-label="Available delivery numbers">{[{ value: 10, label: '10 min' }, { value: 8, label: '8 km' }, { value: 3, label: '3 stops' }].map(chip => <button key={chip.value} type="button" aria-pressed={state.selected === chip.value} onClick={() => patch({ selected: state.selected === chip.value ? null : chip.value })}>{chip.label}{state.vector.includes(chip.value) && <small>Placed</small>}</button>)}</div>
        <div className={e.positions} role="group" aria-label="Delivery A vector positions">{['Distance', 'Planned stops', 'Expected traffic delay'].map((label, index) => <button key={label} type="button" aria-label={`${label} position: ${state.vector[index] ?? 'empty'}`} onClick={() => {
          const next = state.vector.map(value => state.selected !== null && value === state.selected ? null : value);
          next[index] = state.selected;
          patch({ vector: next, selected: null, vectorFeedback: null, vectorDone: false });
        }}><small>{index + 1}. {label}</small><strong>{state.vector[index] ?? 'Place a number'}</strong></button>)}</div>
        <div className={e.actions}><button type="button" className={e.action} disabled={state.vector.some(value => value === null)} onClick={() => { const correct = state.vector.every((value, index) => value === records[0].values[index]); patch({ vectorFeedback: correct ? 'correct' : 'retry', vectorDone: correct, vectorAttempts: state.vectorAttempts + 1 }); }}>Check vector</button><button className={e.secondary} type="button" onClick={() => patch({ vector: [null, null, null], selected: null, vectorFeedback: null, vectorDone: false })}>Reset vector</button></div>
        <Feedback>{state.vectorFeedback === 'correct' ? <><p><strong>Correct!</strong></p><p>You've represented Delivery A as <strong>[8, 3, 10]</strong>.</p><p>Each number is in the right position:</p><ul><li>8: Distance</li><li>3: Planned stops</li><li>10: Expected traffic delay</li></ul><p>Together, these numbers form a feature vector.</p></> : state.vectorFeedback === 'retry' ? <><p><strong>Check the order of your numbers.</strong></p><p>The first number represents distance, the second represents planned stops, and the third represents expected traffic delay.</p><p>Even if you use the right numbers, placing them in the wrong order changes their meaning.</p></> : state.selected !== null && <p>You selected {state.selected}. Now choose where it belongs.</p>}</Feedback>
        {state.vectorAttempts >= 2 && !state.vectorDone && <details className={e.hint}><summary>View additional guidance</summary><p>Delivery A travels 8 km, has 3 planned stops, and has 10 minutes of expected traffic delay. Match the units on each chip to the position label.</p></details>}
        <p>We could also choose a different feature order. What matters is that we use the same order for every delivery.</p>
        <details className={e.hint}><summary>View all delivery records</summary><DeliveryRecords/></details>
        {footer('Check another delivery', () => goPart(2), !state.vectorDone)}
      </section>}
      {state.part === 2 && <section className={e.workspace}>
        <h2 ref={taskHeading} tabIndex={-1}>Are the numbers in the right order?</h2><RecordReminder index={1}/><p>Someone represented this delivery as: <strong className={e.vectorText}>[5, 4, 2]</strong></p><p>Remember our feature order: <strong>{shortOrder}</strong></p>
        <Choice question="What's wrong with this vector?" options={['Nothing. All three numbers are there.', 'The second and third numbers are in the wrong positions.', 'We should include the actual delivery time as another feature.']} correct={1} value={state.inconsistent} onChange={inconsistent => patch({ inconsistent })} feedback={[
          "Having the right numbers is not enough. They must also be in the right order.\nLook at what the second and third positions represent.",
          "Correct!\nThe numbers are right, but two of them are in the wrong positions.\nThe correct vector is [5, 2, 4].\nThe second number represents planned stops, and the third represents expected traffic delay.",
          "The actual delivery time is what we're trying to predict.\nIt is our target, so we keep it separate from the input features.",
        ]}/>
        {footer('Bring examples together', () => goPart(3), !state.inconsistent.done)}
      </section>}
      {state.part === 3 && <section className={e.workspace}>
        <h2 ref={taskHeading} tabIndex={-1}>Bring the examples together</h2><p>We've seen how to represent one delivery using a vector.</p><p>Now let's organize all four deliveries using the same feature order.</p>
        <p><strong>{order}</strong></p>
        <ol className={e.vectorList} aria-label="Individual delivery vectors">{records.map(record => <li key={record.id}><b>{record.id}</b> <span>[{record.values.join(', ')}]</span></li>)}</ol>
        <p>Add the deliveries one by one. Watch how each vector becomes a row in the feature matrix (X), while its target is kept separately in y.</p>
        <div className={e.matrix}>
          <table className={e.recordsTable}><caption>Feature matrix (X) with matched targets (y)</caption><thead><tr><th scope="col" rowSpan={2}>Delivery</th><th scope="colgroup" colSpan={3}>Feature matrix (X)</th><th className={e.target}>Targets (y)</th></tr><tr><th scope="col">Distance (km)</th><th scope="col">Planned stops</th><th scope="col">Expected traffic delay (min)</th><th scope="col" className={e.target}>Actual delivery time (min)</th></tr></thead><tbody>{records.slice(0, state.rows).map(record => <tr key={record.id}><th scope="row">{record.id}</th>{record.values.map((value, index) => <td key={index}>{value}</td>)}<td className={e.target}>{record.target}</td></tr>)}</tbody></table>
          <div className={e.mobileRecords} aria-label="Feature matrix X and matched targets y">{records.slice(0, state.rows).map(record => <section key={record.id}><h3>Delivery {record.id}</h3><p><b>X row:</b> [{record.values.join(', ')}]</p><p className={e.target}><b>Matched target (y):</b> {record.target} min</p></section>)}</div>
          <Feedback><p>{state.rows === 0 ? 'No rows added yet.' : `Delivery ${records[state.rows - 1].id} added. ${state.rows} of 4 rows are represented.`}</p></Feedback>
        </div>
        {state.rows < 4 && <button className={e.action} type="button" onClick={() => patch({ rows: state.rows + 1 })}>Add Delivery {records[state.rows].id}</button>}
        {state.rows === 4 && <><p className={e.target}><strong>Targets (y): [42, 25, 61, 31] minutes</strong></p><p>Each row in X represents one delivery.</p><p>Each column in X represents the same feature for every delivery.</p><p>Each target value in y matches its delivery.</p><p><strong>Together, the feature vectors and their targets form a labeled dataset.</strong></p><div className={e.transition}><p>We now have several examples organized in the same way.</p><p><strong>But how do we represent a new delivery when we don't know how long it will take?</strong></p></div></>}
        {footer('Continue to the Final Check', () => go(4, true), state.rows !== 4)}
      </section>}
    </>}

    {stage === 4 && <>
      <p>A new delivery is about to begin.</p><p>Let's use what you've learned to represent this delivery.</p>
      <dl className={e.newDelivery}><div><dt>Planned route distance</dt><dd>6 km</dd></div><div><dt>Planned stops</dt><dd>2</dd></div><div><dt>Expected traffic delay</dt><dd>8 minutes</dd></div><div className={e.target}><dt>Actual delivery time</dt><dd>Unknown</dd></div></dl>
      <section className={e.workspace}>
        <h2>Represent the new delivery</h2><p>Create a feature vector using the same feature order as before.</p><p><strong>{shortOrder}</strong></p>
        <form onSubmit={event => { event.preventDefault(); const correct = state.finalValues.every((value, index) => value.trim() !== '' && Number(value) === [6, 2, 8][index]); patch({ finalVectorFeedback: correct ? 'correct' : 'retry', finalVectorDone: correct, finalVectorAttempts: state.finalVectorAttempts + 1 }); }}>
          <fieldset className={e.finalInputs}><legend>Feature vector</legend>{['Distance (km)', 'Planned stops', 'Expected traffic delay (min)'].map((label, index) => <label key={label}><span>{label}</span><input type="number" inputMode="numeric" min="0" step="1" required aria-describedby="final-vector-feedback" value={state.finalValues[index]} onChange={event => patch({ finalValues: state.finalValues.map((value, i) => i === index ? event.target.value : value), finalVectorFeedback: null, finalVectorDone: false, assisted: false })}/></label>)}</fieldset>
          <button className={e.action} type="submit" disabled={state.finalValues.some(value => !value.trim())}>Check my vector</button>
        </form>
        <div id="final-vector-feedback"><Feedback>{state.finalVectorFeedback === 'correct' ? <Copy text={"Well done!\nYou've used the same feature order as before. Each number represents the right feature."}/> : state.finalVectorFeedback === 'retry' && (finalHasRightValues ? <><p><strong>Check the order of your numbers.</strong></p><p>You have the right numbers, but some are in the wrong positions.</p><p>Check what each position represents.</p></> : <><p><strong>Check your numbers.</strong></p><p>Some numbers don't match the delivery information. Look at the delivery details and try again.</p></>)}</Feedback></div>
        {state.finalVectorAttempts > 0 && !state.finalVectorDone && <details className={e.hint}><summary>View a hint</summary><p>Look at the feature order and match each position with the correct information from the delivery.</p></details>}
      </section>
      <section className={e.workspace}><h2>Keep the target separate</h2><Choice question="Why haven't we included the actual delivery time in this vector?" options={['Because the actual delivery time is never useful in AI.', "Because it is the unknown value we're trying to predict.", 'Because vectors can only contain three values.']} correct={1} value={state.finalTarget} onChange={finalTarget => patch({ finalTarget, assisted: false })} feedback={[
        "The actual delivery time is useful as a target for completed deliveries.\nBut for a new delivery, we don't know this value yet.",
        "Exactly!\nWe don't know how long this delivery will take yet.\nThat's what we want the model to predict using the available information.",
        <><p>A feature vector can contain more or fewer than three values.</p><p>Our vector has three values because we chose three features.</p><p>The actual delivery time is our unknown target, not an input.</p></>,
      ]}/>{state.finalTarget.attempts > 0 && !state.finalTarget.done && <details className={e.hint}><summary>View a target hint</summary><p>Look at the new delivery's information.</p><p>Which value will we only know after the delivery is complete?</p></details>}</section>
      {canOfferExplanation && !finalComplete && <div className={e.support}><p>You can keep trying, or review an explanation of both tasks and continue.</p><button className={e.action} type="button" onClick={() => patch({ assisted: true })}>View an explanation and continue</button>{state.assisted && <><p>The correct vector is <strong>[6, 2, 8]</strong>.</p><p>The first number represents distance, the second represents planned stops, and the third represents expected traffic delay.</p><p>We don't know the actual delivery time yet. It is the value we're trying to predict, so we keep it separate from the inputs.</p><p>You can now continue, or change your answers and try again.</p></>}</div>}
      {footer('Continue to completion', () => go(5, true), !finalComplete && !state.assisted)}
    </>}

    {stage === 5 && <>
      <p>You started by learning how mathematics helps us work with information. You then explored how real-world information can be represented for an AI model.</p><p>In this exercise, you applied these ideas to a delivery-time prediction problem.</p>
      <h2>What you practiced</h2><ul>{['Identifying what we want to predict (the target).', 'Choosing useful information (the features).', 'Keeping the features and target separate.', 'Representing information using vectors.', 'Using the same feature order for every example.', 'Bringing examples together to form a dataset.'].map(item => <li key={item}>{item}</li>)}</ul>
      <aside className={s.mentalModel}><LineIcon name="intuition"/><div><b>Key takeaway</b><p>Before a model can learn from data, we need to understand the problem, choose useful information and organize it consistently.</p></div></aside>
      <h2>What's next?</h2><p>We now have data organized in a way a model can work with.</p><p><strong>But how does a model use this data to make predictions? And how do we know when its predictions are wrong?</strong></p><p>We'll explore these questions in the next block.</p>
      <aside className={e.nextBlock}><b>Block 02: Models and Mistakes</b><p>Model · Loss</p><p>Coming soon</p></aside>
      <p>This marks the end of the guided activity. You can return to the lessons or try the exercise again whenever you like.</p>
      <footer className={e.footer}><Link className={s.continueButton} to="/learn?topic=mathematics&step=1">Back to Block 1 <Arrow/></Link><button className={e.secondary} type="button" onClick={restart}>Try the exercise again</button><button className={e.secondary} type="button" onClick={() => go(4)}>Review final check</button></footer>
    </>}
  </div>;
}
