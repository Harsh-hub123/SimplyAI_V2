import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LineIcon } from '../components/Icons';
import { Arrow, Bars, BigPicture, InformationVisual, lessonImage, Matrix, Vector } from '../components/learn/LessonVisuals';
import s from '../components/learn/Learn.module.css';
import { BlockOneExercise, ExerciseEntry, exerciseRoute } from '../components/learn/BlockOneExercise';
import { instructionalDestination, readLearningLocation, saveLearningLocation } from '../data/learningLocation';

const titles = [<>Why does AI need <mark>mathematics</mark>?</>, <>How do we <mark>organize information</mark> for an AI model?</>, <>Understanding <mark>relationships and change</mark></>, <>A prediction is <mark>not the truth.</mark></>, <>The <mark>big picture.</mark></>];
const nextCopy = [
  ['Numbers are useful. But one number cannot describe everything.', 'So how can mathematics organize many pieces of information together?'],
  ['Now we can organize information mathematically. But AI is not only about storing numbers.', 'How can mathematics help us describe relationships and change?'],
  ['Mathematics helps us organize information, describe relationships and understand change.', 'But how does it help when the answer is uncertain?'],
  ["We’ve now met four different roles mathematics plays in AI.", 'Let’s put the whole picture together.'],
  ['We have seen how mathematics helps us represent and organize information.', 'Next, we’ll explore how to turn real-world information into meaningful data for a specific task.'],
];

function MentalModel({ children, final = false }: { children: React.ReactNode; final?: boolean }) {
  return <aside className={s.mentalModel}><LineIcon name={final ? 'intuition' : 'brain'}/><div><b>{final ? 'Key takeaway' : 'Mental model'}</b><p>{children}</p></div></aside>;
}

function ScreenOne() {
  return <>
    <div className={s.twoColumns}><div>
      <p>Look around you.</p>
      <ul><li>A house has a size, a location, an age and a price.</li><li>An image contains colours, shapes and patterns.</li><li>A sentence contains words and meaning.</li><li>A sound changes over time.</li></ul>
      <p>We understand these things naturally.</p>
      <p>But a computer needs information to be described in a precise form before it can work with it.</p>
      <p>This is where mathematics becomes useful.</p>
      <p>Mathematics gives us ways to describe information using numbers and to work with those numbers in a consistent way.</p>
      <p>It helps us turn things from the real world into something a computer can process, compare and eventually learn from.</p>
      <h2 className={s.editorialHeading}>Think of mathematics as a <mark>language.</mark></h2>
      <p>Just as we use words to describe ideas to each other, AI systems use mathematical structures to describe and work with information.</p>
      <p>We don’t need to master all of mathematics before understanding AI.<br/>For now, we only need to understand why it is there and what role it plays.</p>
    </div><InformationVisual/></div>
    <MentalModel>Mathematics gives AI a precise language for working with information.</MentalModel>
  </>;
}

function HouseDetailIcon({ name }: { name: 'size' | 'bedrooms' | 'age' }) {
  const paths = {
    size: <><path d="m2 11 10-8 10 8M5 9v12h14V9M9 21v-7h6v7"/></>,
    bedrooms: <><path d="M3 4v17M3 14h18v7M3 10h7a3 3 0 0 1 3 3v1M13 11h6a2 2 0 0 1 2 2v1"/></>,
    age: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h1M12 14h1M16 14h1M8 18h1M12 18h1"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ScreenTwo() {
  return <div className={s.screenTwo}>
    <section className={s.houseProfile} aria-label="House example">
      <img className={s.profilePhoto} src={`${import.meta.env.BASE_URL}images/learn/house-dusk.png`} alt="A modern two-storey house with warm illuminated windows at dusk"/>
      <div className={s.profileCopy}>
        <p>Imagine building a model that estimates house prices. To make a prediction, it can use details such as:</p>
        <ul className={s.profileDetails}>
          <li><HouseDetailIcon name="size"/><span>Size: <strong>1,200 sq ft</strong></span></li>
          <li><HouseDetailIcon name="bedrooms"/><span>Bedrooms: <strong>3</strong></span></li>
          <li className={s.ageDetail}><HouseDetailIcon name="age"/><span>Age: <strong>8 years</strong></span></li>
        </ul>
        <p>Mathematics gives us ways to organize these numbers. Let’s start with a single value.</p>
      </div>
    </section>

    <section className={`${s.teachingSection} ${s.scalarPanel}`} aria-labelledby="scalar-heading">
      <div className={s.scalarCopy}>
        <h2 id="scalar-heading">1. <mark>A scalar:</mark> one number</h2>
        <p>Suppose a house is 8 years old.</p>
        <p>The number 8 is a <strong>scalar</strong>. A scalar is simply a single numerical value.</p>
        <p>It could describe a house’s age, its size or its price. Here, it represents just one detail about our house.</p>
      </div>
      <div className={s.scalarExample}><span>8</span><small>Age (years)</small></div>
      <p className={s.scalarCaption}><span><strong>8</strong> <span aria-hidden="true">→</span> One value describing the house’s age</span></p>
    </section>

    <div className={s.teachingPair}>
      <section className={`${s.teachingSection} ${s.pairedPanel}`} aria-labelledby="vector-heading">
        <h2 id="vector-heading">2. <mark>A vector:</mark> an ordered list of numbers</h2>
        <p>To estimate the price, our model can use several details about the same house:</p>
        <ul><li>Size: 1,200 sq ft</li><li>Bedrooms: 3</li><li>Age: 8 years</li></ul>
        <p>We can arrange these numbers into a <strong>vector</strong>:</p>
        <Vector labeled/>
        <p>A vector keeps the values together in a specific order. Here, the first position means size, the second means bedrooms, and the third means age.</p>
        <p>The model can use these values together as information about one house.</p>
        <p className={s.visualCaption}><strong>[1200, 3, 8]</strong> <span aria-hidden="true">→</span> Several details describing one house</p>
      </section>
      <section className={`${s.teachingSection} ${s.pairedPanel}`} aria-labelledby="matrix-heading">
        <h2 id="matrix-heading">3. <mark>A matrix:</mark> numbers arranged in rows and columns</h2>
        <p>Now suppose we have information about several houses:</p>
        <div className={s.matrixScroll}><Matrix detailed/></div>
        <p>The numbers form a <strong>matrix</strong>: a rectangular arrangement of values in rows and columns.</p>
        <p>Here, each row describes one house, and each column holds the same type of detail across houses.</p>
        <p>Arranging the numbers this way gives an AI model a consistent format for working with information about many houses.</p>
      </section>
    </div>

    <aside className={s.whyNote}><LineIcon name="brain"/><div><h2>Why does this matter for AI?</h2><p>The model needs these details arranged consistently. If the first position represents size for one house, it should represent size for every house. Changing the order would mix up what the values represent.</p></div></aside>
    <MentalModel>Mathematics gives us ways to represent and organize data, turning individual details into a structure that AI models can work with.</MentalModel>
  </div>;
}

function ScreenThree() {
  return <div className={s.screenThree}>
    <div className={s.relationshipIntro}>
      <p>So far, we have seen how mathematics can help us organize information. But AI also needs to understand how different pieces of information are related.</p>
      <p>Suppose we are looking at houses. A larger house may often have a higher price than a smaller one. That means there is some relationship between:</p>
      <p className={s.relationshipAccent}>House size <Arrow/> House price</p>
      <p>Mathematics gives us a way to describe relationships like this.</p>
    </div>
    <div className={s.relationshipPanels}>
      <section className={s.relationshipPanel} aria-labelledby="function-heading">
        <header><span aria-hidden="true">01</span><h2 id="function-heading">A relationship can be described as a <em>function</em></h2></header>
        <p>Imagine a simple rule: “Double the number.”</p>
        <div className={s.doublingExamples}>
          <p>Give it 3, and you get 6.</p>
          <p>Give it 5, and you get 10.</p>
        </div>
        <p>The number you provide is the input. The answer you get is the output. The rule connecting them is called a function.</p>
        <div className={s.doublingFlow} role="group" aria-label="Doubling function example">
          <div className={s.relationshipStage}><span className={s.functionNumber}>3</span><small>Input</small></div>
          <Arrow/>
          <div className={s.relationshipStage}><span>Double it</span><small>Function</small></div>
          <Arrow/>
          <div className={s.relationshipStage}><span className={s.functionNumber}>6</span><small>Output</small></div>
        </div>
        <p>An AI model works with the same basic idea. For example:</p>
        <div className={s.houseModelFlow} role="group" aria-label="House-price model example">
          <span>Information about a house</span><Arrow/><span>Model</span><Arrow/><span>Estimated price</span>
        </div>
        <p>In our doubling example, we chose the rule ourselves. During training, an AI model learns how to connect inputs to useful outputs from examples.</p>
      </section>
      <section className={s.relationshipPanel} aria-labelledby="change-heading">
        <header><span aria-hidden="true">02</span><h2 id="change-heading">What happens when the input <em>changes?</em></h2></header>
        <p>Now consider a simple house-price model. Keeping the model unchanged, let’s compare two inputs:</p>
        <p className={s.sameModel}>Same model</p>
        <div className={s.priceComparison}>
          <table>
            <caption className="sr-only">Estimated prices from the same model. The final row shows the change between the two examples.</caption>
            <thead><tr><th scope="col">House size</th><th scope="col">Estimated price</th></tr></thead>
            <tbody><tr><td>1,200 sq ft</td><td>₹50 lakh</td></tr><tr><td>1,500 sq ft</td><td>₹60 lakh</td></tr></tbody>
            <tfoot><tr><td>+300 sq ft</td><td>+₹10 lakh</td></tr></tfoot>
          </table>
        </div>
        <p>The house size increased by 300 sq ft, and the estimated price increased by ₹10 lakh.</p>
        <p>This raises a useful question:</p>
        <p className={s.relationshipAccent}>How much does the result change when we change the input?</p>
        <p><strong>Calculus</strong> is a branch of mathematics that helps us study change, including how a small change in one quantity affects another.</p>
        <p>Later, we’ll use this idea to understand how small adjustments to a model can help reduce its error.</p>
        <p>We don’t need formulas yet. For now, remember:</p>
        <p className={s.relationshipConclusion}>Calculus helps us understand how a small change can affect a result.</p>
      </section>
    </div>
    <MentalModel>Mathematics helps us describe <mark>relationships</mark> and understand how a <mark>change</mark> in one quantity affects another.</MentalModel>
  </div>;
}

function ScreenFour() {
  return <div className={s.screenFour}>
    <div className={s.uncertaintyIntro}>
      <p>So far, we have seen how mathematics helps us:</p>
      <ul><li>organize information</li><li>describe relationships</li><li>understand change</li></ul>
      <div className={s.uncertaintyBridge}>
        <p>But there is one more idea that matters deeply in AI:</p>
        <p className={s.uncertaintyPremise}>A model does not know the correct answer in advance.</p>
      </div>
      <p>When it sees something new, it uses what it has learned to estimate what the answer is most likely to be. That estimate is a prediction.</p>
      <p>Sometimes the prediction is right. Sometimes it is wrong.</p>
    </div>
    <p className={s.uncertaintyLabel}>Uncertainty and probability</p>
    <div className={s.uncertaintyPanels}>
      <section className={s.uncertaintyPanel} aria-labelledby="best-guess-heading">
        <header><span aria-hidden="true">01</span><h2 id="best-guess-heading">A model’s best guess can still be wrong</h2></header>
        <p>The model’s estimated probabilities are:</p>
        <figure className={s.initialEstimates} aria-label="Illustrative estimates for a photograph showing a dog: Cat 58%, Dog 37%, Fox 5%.">
          <div className={s.estimateMedia}>
            <div className={s.dogPortrait}><img src={lessonImage('dog')} alt="A golden retriever’s face. The actual animal is a dog."/></div>
            <div className={s.estimateChart}><Bars/><p className={s.estimatesCaption}>Illustrative model estimates</p></div>
          </div>
          <figcaption className={s.predictedActual}><span>Predicted: <strong>Cat</strong></span><span aria-hidden="true"> · </span><span>Actual: <strong>Dog</strong></span></figcaption>
        </figure>
        <p>Cat has the highest percentage, so the model predicts Cat. But the image shows a Dog.</p>
        <p>The model chose the answer it considered most likely and still made a mistake.</p>
        <p className={s.uncertaintyEmphasis}>‘Most likely’ does not mean ‘definitely correct.’</p>
        <p>But how strongly does a model favor its chosen answer? Let’s compare two examples.</p>
      </section>
      <section className={s.uncertaintyPanel} aria-labelledby="different-uncertainty-heading">
        <header><span aria-hidden="true">02</span><h2 id="different-uncertainty-heading">The same prediction can carry different uncertainty</h2></header>
        <p>Imagine a model choosing between Cat and Dog:</p>
        <figure className={s.probabilityCases} aria-label="Comparison of illustrative Cat and Dog probabilities on the same 0–100% scale">
          <section className={s.uncertaintyCase} aria-labelledby="case-a-heading">
            <h3 id="case-a-heading"><span>Case A</span> — Cat: 99% · Dog: 1%</h3>
            <Bars values={[["Cat", 99], ["Dog", 1]]}/>
            <p>The model strongly favors Cat.</p>
          </section>
          <section className={s.uncertaintyCase} aria-labelledby="case-b-heading">
            <h3 id="case-b-heading"><span>Case B</span> — Cat: 51% · Dog: 49%</h3>
            <Bars values={[["Cat", 51], ["Dog", 49]]}/>
            <p>The model is almost evenly split.</p>
          </section>
        </figure>
        <p>Both cases produce the prediction Cat, but the probabilities show a very different level of uncertainty.</p>
        <p>The answer alone doesn’t tell us how strongly the model favors it.</p>
      </section>
    </div>
    <section className={s.uncertaintyInsights} aria-label="Probability and AI">
      <section className={s.uncertaintyInsight} aria-labelledby="probability-core-heading">
        <LineIcon name="intuition"/>
        <div><h2 id="probability-core-heading">Core Idea</h2><p>Probability gives us a way to describe and reason about uncertainty. It helps us look beyond the model’s final answer and understand how strongly it favors different possibilities.</p></div>
      </section>
      <section className={s.uncertaintyInsight} aria-labelledby="probability-relevance-heading">
        <LineIcon name="brain"/>
        <div><h2 id="probability-relevance-heading">Why does this matter in AI?</h2><p>AI often makes predictions from incomplete or unclear information.</p><p>Probability helps us describe the uncertainty in those predictions.</p><p>We’ll explore this step by step as we learn how AI models work.</p></div>
      </section>
    </section>
    <MentalModel><strong className={s.uncertaintyTakeaway}>A prediction is an estimate, not a guarantee.</strong> Probability gives us a way to express uncertainty in numbers and compare how likely different outcomes are.</MentalModel>
  </div>;
}

function ScreenFive() {
  const [explanationOpen, setExplanationOpen] = useState(false);
  return <>
    <div className={s.summaryIntro}>
      <p>Throughout this topic, we have seen that mathematics is more than numbers and formulas.</p>
      <p>It gives us ways to represent information, describe relationships, understand change and reason about uncertainty.</p>
      <p><strong>Together, these ideas form an important foundation for understanding how AI works.</strong></p>
    </div>
    <BigPicture/>
    <div className={s.reflections}>
      <aside><LineIcon name="feedback"/><div><h2>You don’t need to master the formulas yet.</h2><p>For now, focus on understanding what mathematics helps us do and why it matters in AI.</p><p>As we move forward, we’ll revisit these ideas and gradually understand the mathematics behind them.</p></div></aside>
      <aside><LineIcon name="why"/><div><p>Before moving on, can you explain in your own words why AI needs mathematics?</p><p className={s.thinkingPrompt}>Take a moment to think about it...</p>
        <button className={s.reflectionToggle} type="button" aria-expanded={explanationOpen} aria-controls="mathematics-possible-explanation" onClick={() => setExplanationOpen(!explanationOpen)}>View a possible explanation <span aria-hidden="true">{explanationOpen ? '−' : '+'}</span></button>
        <p id="mathematics-possible-explanation" className={s.reflectionExplanation} hidden={!explanationOpen}>Mathematics helps AI represent real-world information, describe relationships between inputs and outputs, understand how changes affect results, and reason about uncertainty.</p>
      </div></aside>
    </div>
    <MentalModel final><mark>Mathematics is the language</mark> through which AI represents information, describes relationships, understands change and reasons about uncertainty.</MentalModel>
  </>;
}

function DataOne() {
  return <>
    <p>In Mathematics, we learned how to represent a house using numbers.<br/>Now let’s put that information to use.</p>
    <p>Suppose we want a model to estimate a house’s selling price.</p>
    <h2 className={s.editorialHeading}>What would the model need to know?</h2>
    <div className={s.twoColumns}><div>
      <p>Let’s start with a house that has already been sold.</p>
      <p>These details give us clues about the house. The model can use them to estimate its price.</p>
      <p>In machine learning, we call these clues <em>features</em>. They are the <em>inputs</em> we provide to the model.</p>
      <p>Other details, such as location and condition, might also help.</p>
      <p>The selling price is our <mark><strong>target</strong></mark>: the value we want the model to predict.</p>
      <p>Because this house has already been sold, we know both its features and its actual selling price.</p>
    </div><figure className={s.dataHouse}>
      <img src={`${import.meta.env.BASE_URL}images/learn/house-dusk.png`} alt="A house with warm illuminated windows at dusk"/>
      <figcaption>A house already sold</figcaption><h3>Features / inputs</h3>
      <dl><div><dt>Size</dt><dd>1,200 sq ft</dd></div><div><dt>Bedrooms</dt><dd>3</dd></div><div><dt>Age</dt><dd>8 years</dd></div></dl>
      <div className={s.dataTarget}><b>Target</b><span>Recorded selling price</span><strong>₹50 lakh</strong></div>
    </figure></div>
    <p className={s.dataClosing}>For a new house, we can provide the same kinds of features and ask the model to estimate the price.</p>
    <MentalModel>Features are the information we give the model to make a prediction.<br/>The target is the value we want the model to predict.</MentalModel>
  </>;
}

function DataTwo() {
  return <><p>One sold house gives us one example. To learn useful patterns, a model needs many examples.</p><p>Let’s bring several houses together, keeping the same details in the same order.</p>
    <div className={s.matrixScroll}><table className={s.dataTable}><caption>Illustrative examples of houses already sold</caption><thead><tr><th>Size (sq ft)</th><th>Bedrooms</th><th>Age (years)</th><th>Price (₹ lakh)</th></tr></thead><tbody>{[['1,200', '3', '8', '50'], ['1,500', '4', '5', '65'], ['900', '2', '12', '35']].map(row => <tr key={row[0]}>{row.map((value, i) => <td key={i}>{value}</td>)}</tr>)}</tbody></table></div>
    <div className={s.teachingPair}><section className={s.relationshipPanel}><h2>Each row is an example</h2><p>One row describes one house: its features and the recorded price we want the model to learn to predict.</p><p>A collection of examples is called a <em>dataset</em>.</p></section><section className={s.relationshipPanel}><h2>Each column has a purpose</h2><p>Size, bedrooms and age are feature columns. Selling price is the target column.</p><p>The features form a matrix, with each target paired with its matching row.</p></section></div>
    <p className={s.dataClosing}>During training, a model learns patterns connecting features with targets. Later, we check its predictions on examples it did not learn from.</p><MentalModel>A dataset brings examples together in a consistent structure. Each example pairs useful inputs with a known target.</MentalModel></>;
}

function DataThree() {
  const [answer, setAnswer] = useState<string | null>(null);
  const answers = ['[1500, 5, 3]', '[1500, 3, 5]', '[3, 1500, 5]'];
  const feedback = [
    "Not quite. You've swapped the bedroom and age values. The second position represents bedrooms, and the third represents age. Try again.",
    'Correct! Each value is in its intended position: 1,500 sq ft, 3 bedrooms, and 5 years.',
    'Not quite. The first position represents size, not bedrooms. Check the feature order and try again.',
  ];
  return <div className={s.meaningScreen}>
    <p>A list of numbers is useful only when we know what each number represents.</p><Vector labeled/>
    <p>In our representation, these values describe a house’s size, number of bedrooms, and age.</p>
    <section className={s.relationshipPanel} aria-labelledby="consistent-meaning-heading">
      <h2 id="consistent-meaning-heading">Keep the meaning consistent</h2>
      <p>Our chosen order is: <strong>Size (sq ft) → Bedrooms → Age (years)</strong></p>
      <p>For a house with 900 sq ft, 2 bedrooms, and an age of 12 years, the correct representation is:</p>
      <div className={s.meaningComparison}>
        {[{ title: 'Correct representation', values: [900, 2, 12], correct: true }, { title: 'Incorrect under our chosen order', values: [900, 12, 2], correct: false }].map(example => <figure key={example.title} className={example.correct ? s.meaningCorrect : s.meaningSwapped}>
          <figcaption>{example.correct ? '✓ ' : '↔ '}{example.title}</figcaption>
          <div className={`${s.labeledVector} ${s.meaningVector}`} role="img" aria-label={`[${example.values.join(', ')}]: ${example.values[0]} square feet, ${example.values[1]} bedrooms, ${example.values[2]} years old.${example.correct ? '' : ' Bedroom and age values are swapped for the intended house.'}`}>
            <span className={s.vectorBracket} aria-hidden="true">[</span>
            {example.values.map((value, index) => <span key={index} className={s.meaningPosition} aria-hidden="true">
              {index > 0 && <span className={s.meaningComma}>,</span>}
              <span className={`${s.vectorValue} ${!example.correct && index > 0 ? s.swappedValue : ''}`}>{value}</span>
              <small>{['Size', 'Bedrooms', 'Age'][index]}<span>{['(sq ft)', '\u00a0', '(years)'][index]}</span></small>
            </span>)}
            <span className={s.vectorBracket} aria-hidden="true">]</span>
          </div>
        </figure>)}
      </div>
      <p>Under our chosen feature order, swapping the values changes the house being described. The model receives information about 12 bedrooms and an age of 2 years instead of the intended house.</p>
      <p>The same principle applies to units. If size is measured in square feet, we should not suddenly provide a value measured in square metres as though it were square feet.</p>
    </section>
    <div className={s.teachingPair}>
      <section className={s.relationshipPanel}><h2>Choose information for the task</h2><p>Not every detail about a house will be useful for estimating its price.</p><p>Size, location, age, and condition may provide useful clues. The information we choose determines what the model can work with.</p><p>Some details, such as location, also need to be represented in a suitable form. We’ll explore how to do that later.</p></section>
      <section className={s.relationshipPanel}><h2>Use information available when predicting</h2><p>For a new house, we don’t know its selling price yet.</p><p>That is the value we want to predict, so we cannot provide it as an input.</p><p>We must choose features that will be available when the prediction is made.</p></section>
    </div>
    <MentalModel><strong>A useful representation preserves meaning.</strong><span className={s.mentalSupporting}>Every example must follow a consistent feature structure, and the inputs must be available when we make a prediction.</span></MentalModel>
    <fieldset className={s.meaningCheck} aria-describedby="meaning-check-question">
      <legend>Optional understanding check</legend>
      <p id="meaning-check-question">A house has 1,500 sq ft, 3 bedrooms, and is 5 years old.<br/>Using the order <strong>[Size, Bedrooms, Age]</strong>, which representation is correct?</p>
      <div className={s.meaningOptions}>{answers.map((value, index) => <label key={value}><input type="radio" name="meaning-answer" value={value} checked={answer === value} aria-describedby={answer === value ? 'meaning-answer-feedback' : undefined} onChange={() => setAnswer(value)}/><span>{['A', 'B', 'C'][index]}. {value}</span></label>)}</div>
      <p id="meaning-answer-feedback" className={s.meaningFeedback} role="status" aria-live="polite" aria-atomic="true">{answer === null ? 'Choose an answer to check your understanding, or continue when you’re ready.' : <><b>Answer {['A', 'B', 'C'][answers.indexOf(answer)]}</b><span>{feedback[answers.indexOf(answer)]}</span></>}</p>
    </fieldset>
  </div>;
}

function DataFour() {
  return <div className={s.conclusionScreen}>
    <p>Throughout this topic, we have seen how information about the real world can be organized for a particular task.</p>
    <p>But data representation is more than arranging numbers into rows and columns.</p>
    <p><strong>It is about deciding what information a model gets to work with and how that information is represented.</strong></p>
    <section aria-labelledby="model-receives-heading">
      <h2 id="model-receives-heading" className={s.editorialHeading}>What does the model actually receive?</h2>
      <div className={s.conclusionComparison}>
        <figure>
          <img className={s.conclusionMedia} src={`${import.meta.env.BASE_URL}images/learn/house-dusk.png`} alt="A modern two-storey house with warm illuminated windows at dusk"/>
          <figcaption><b>The real-world house</b><p>Size, bedrooms, age, location, condition, garden, surroundings and many other details.</p></figcaption>
        </figure>
        <figure>
          <div className={`${s.conclusionMedia} ${s.representedMedia}`}><Vector labeled/></div>
          <figcaption><b>The represented house</b><p>Only the information we have chosen to provide.</p></figcaption>
        </figure>
      </div>
      <div className={s.conclusionExplanation}>
        <p>The model receives the representation, not the house itself.</p>
        <p>If location is not included, the model cannot directly use that information. If the feature order is inconsistent, the information it receives may have the wrong meaning.</p>
        <p>This is why choosing relevant information and representing it consistently matters.</p>
      </div>
    </section>
    <section aria-labelledby="put-understanding-together">
      <h2 id="put-understanding-together" className={s.editorialHeading}>Put your understanding together</h2>
      <p>We now have a way to:</p>
      <ul><li>Choose information based on a task.</li><li>Distinguish inputs from the value we want to predict.</li><li>Organize examples into a dataset.</li><li>Preserve the meaning of information across examples.</li></ul>
    </section>
    <MentalModel final><strong>Data representation turns real-world information into clear, consistent clues that a model can learn from.</strong></MentalModel>
  </div>;
}

const dataScreens = [DataOne, DataTwo, DataThree, DataFour];
const dataTitles = [<>Give the information a <mark>purpose</mark></>, <>Bring <mark>examples together</mark></>, <>Give numbers <mark>meaning</mark></>, <>The <mark>big picture.</mark></>];
const dataLabels = ['Give information a purpose', 'Bring examples together', 'Give numbers meaning', 'The big picture'];
const dataNext = [ ['This is just one house. What happens when', 'we bring several examples together?'], ['Our examples now have a consistent structure.', 'How do we make sure the numbers carry the right meaning?'], ['We have useful information in a consistent form.', 'Let’s put the whole picture together.'], ['We have seen how to turn real-world information into meaningful examples for a task.', 'Next, we’ll explore how a model learns from these examples.'] ];
const screens = [ScreenOne, ScreenTwo, ScreenThree, ScreenFour, ScreenFive];
const stepLabels = ['Why mathematics?', 'Organizing information', 'Relationships and change', 'Uncertainty', 'The big picture'];

export function LearnPage() {
  const [params, setParams] = useSearchParams();
  const genericEntry = !['topic', 'concept', 'step', 'exercise'].some(key => params.has(key));
  const routeQuery = params.toString();
  const resumeLocation = useMemo(() => genericEntry ? readLearningLocation() : null, [genericEntry, routeQuery]);
  const isExercise = params.get('exercise') === 'delivery-time';
  const requestedTopic = isExercise ? 'block-1-exercise' : params.get('topic') ?? params.get('concept') ?? 'mathematics';
  const isData = requestedTopic === 'data-representation';
  const isPlanned = requestedTopic !== 'mathematics' && !isData && !isExercise;
  const topicTitle = isExercise ? 'Block 1 application' : isData ? 'Data Representation' : 'Mathematics';
  const activeScreens = isData ? dataScreens : screens;
  const rawStep = Number(params.get('step') ?? '1');
  const step = Number.isInteger(rawStep) && rawStep >= 1 && rawStep <= activeScreens.length ? rawStep : 1;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const resumeRef = useRef<HTMLHeadingElement>(null);
  const navigationRef = useRef<HTMLButtonElement>(null);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [mathematicsOpen, setMathematicsOpen] = useState(!isPlanned);
  const [dataOpen, setDataOpen] = useState(isData);
  const [blocksOpen, setBlocksOpen] = useState([true, false, false]);
  const Screen = activeScreens[step - 1];

  useEffect(() => {
    if (!resumeLocation && !isExercise && !isPlanned && instructionalDestination(requestedTopic, rawStep)) {
      saveLearningLocation(requestedTopic, step);
    }
  }, [resumeLocation, isExercise, isPlanned, requestedTopic, rawStep, step]);

  useLayoutEffect(() => {
    setTopicsOpen(false);
    if (!isPlanned) { setMathematicsOpen(!isData && !isExercise); setDataOpen(isData); setBlocksOpen(previous => [true, previous[1], previous[2]]); }
    (resumeLocation ? resumeRef.current : headingRef.current)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step, requestedTopic, resumeLocation]);

  const goToStep = (value: number) => {
    if (value === 0 && isData) setParams({ topic: 'mathematics', step: '5' });
    else if (value === 6 && !isData) setParams({ topic: 'data-representation', step: '1' });
    else setParams({ topic: requestedTopic, step: String(value) });
  };
  const selectStep = () => {
    setTopicsOpen(false);
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const closeTopics = () => {
    setTopicsOpen(false);
    navigationRef.current?.focus({ preventScroll: true });
  };

  return <main id="main-content" tabIndex={-1} className={s.learn}>
    <aside className={s.sidebar}>
      <button ref={navigationRef} className={s.topicToggle} type="button" aria-expanded={topicsOpen} aria-controls="learn-topics" onClick={() => topicsOpen ? closeTopics() : setTopicsOpen(true)} onKeyDown={event => { if (event.key === 'Escape') closeTopics(); }}>AI Foundations / {topicTitle} <span aria-hidden="true">{topicsOpen ? '−' : '+'}</span><span className="sr-only"> — Topic navigation</span></button>
      <div id="learn-topics" className={`${s.topicNavigation} ${topicsOpen ? s.topicsOpen : ''}`} onKeyDown={event => { if (event.key === 'Escape' && topicsOpen) { event.stopPropagation(); closeTopics(); } }}>
        <h2>Learn</h2><p>A structured path from<br/>foundations to real AI systems.</p>
        <div className={s.learningGroup}><b>Learning group 01</b><h3>AI Foundations</h3></div><nav className={s.block} aria-label="Block 01 topics">
          <header><button className={s.blockControl} type="button" aria-expanded={blocksOpen[0]} aria-controls="foundation-topics" onClick={() => setBlocksOpen(v => [!v[0], v[1], v[2]])}><span aria-hidden="true">{blocksOpen[0] ? '−' : '+'}</span><span><b>Block 01</b><span>From Reality to Data</span></span></button></header><div id="foundation-topics" hidden={!blocksOpen[0]}>
          <div className={s.topicGroup}>
            <button className={`${s.topicControl} ${!isPlanned && !isData && !isExercise ? s.currentTopic : ''}`} type="button" aria-expanded={mathematicsOpen} aria-controls="mathematics-steps" onClick={() => setMathematicsOpen(!mathematicsOpen)}><span>01</span><strong>Mathematics</strong><span aria-hidden="true">{mathematicsOpen ? '−' : '+'}</span></button>
            <ol id="mathematics-steps" className={s.stepLinks} hidden={!mathematicsOpen}>{stepLabels.map((label, index) => <li key={label}><Link to={`/learn?topic=mathematics&step=${index + 1}`} aria-current={!isPlanned && !isData && !isExercise && step === index + 1 ? 'step' : undefined} onClick={selectStep}><span aria-hidden="true">{index + 1}</span>{label}</Link></li>)}</ol>
          </div>
          <div className={s.topicGroup}>
            <button className={`${s.topicControl} ${isData ? s.currentTopic : ''}`} type="button" aria-expanded={dataOpen} aria-controls="data-steps" onClick={() => setDataOpen(!dataOpen)}><strong>Data Representation</strong><span aria-hidden="true">{dataOpen ? '−' : '+'}</span></button>
            <ol id="data-steps" className={s.stepLinks} hidden={!dataOpen}>{dataLabels.map((label, index) => <li key={label}><Link to={`/learn?topic=data-representation&step=${index + 1}`} aria-current={isData && step === index + 1 ? 'step' : undefined} onClick={selectStep}><span aria-hidden="true">{index + 1}</span>{label}</Link></li>)}</ol>
          </div>
          <div className={s.topicGroup}><Link className={`${s.topicControl} ${s.exerciseLink} ${isExercise ? s.currentTopic : ''}`} to={exerciseRoute} aria-current={isExercise ? 'page' : undefined} onClick={selectStep}><strong>Block 1 application</strong><span aria-hidden="true">→</span></Link></div>
          </div>
        </nav>
        {['Models and Mistakes', 'Learning and Improvement'].map((title, index) => <section className={s.block} key={title}><header><button className={s.blockControl} type="button" aria-expanded={blocksOpen[index + 1]} aria-controls={`planned-block-${index}`} onClick={() => setBlocksOpen(previous => previous.map((open, i) => i === index + 1 ? !open : open))}><span aria-hidden="true">{blocksOpen[index + 1] ? '-' : '+'}</span><span><b>Block 0{index + 2}</b><span>{title}</span></span></button></header><div className={s.blockPreview}>{(index === 0 ? ['Model', 'Loss'] : ['Gradient', 'Optimization']).map(name => <span className={s.plannedTopic} key={name} aria-disabled="true">{name}</span>)}<p id={`planned-block-${index}`} hidden={!blocksOpen[index + 1]}>These topics are planned.</p></div></section>)}
        <p className={s.laterBlocks}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/></svg> More learning groups later</p>
      </div>
    </aside>
    <article className={s.lesson} data-step={isData || isExercise ? undefined : step}>
      <div className={s.lessonMeta} aria-label="Lesson context"><p>AI Foundations<span>/</span><b>Block 01</b><span>/</span>{isPlanned ? "Upcoming topic" : topicTitle}</p>{!isPlanned && !isExercise && <div className={s.stepStatus}><span>Step {step} of {activeScreens.length}</span><span className={s.stepDots} aria-hidden="true">{activeScreens.map((_, index) => <i className={index + 1 === step ? s.activeDot : ''} key={index}/>)}</span></div>}</div>
      {isExercise ? <BlockOneExercise/> : isPlanned ? <><h1 ref={headingRef} tabIndex={-1}>This topic is planned.</h1><p>Mathematics for AI is available to explore. More topics are being developed.</p><Link className={s.continueButton} to="/learn?topic=mathematics&step=1">Explore Mathematics for AI <Arrow/></Link></> : <>
        {resumeLocation && <section className={s.resumePanel} aria-labelledby="continue-learning-heading">
          <div><h2 id="continue-learning-heading" ref={resumeRef} tabIndex={-1}>Continue learning</h2><p>Last opened</p><strong>{resumeLocation.topic.name}</strong><p>Screen {resumeLocation.step} of {resumeLocation.topic.screens.length} · {resumeLocation.screen.title}</p></div>
          <div className={s.resumeActions}><Link className={s.continueButton} to={resumeLocation.route}>Continue learning <Arrow/></Link><Link to="/learn?topic=mathematics&step=1">Start from beginning</Link></div>
        </section>}
        <h1 ref={headingRef} tabIndex={-1} className={!isData && step === 2 ? s.longTitle : ''}>{(isData ? dataTitles : titles)[step - 1]}</h1>
        <Screen/>
        {isData && step === 4 && <ExerciseEntry/>}
        <footer className={s.lessonFooter}>
          <button type="button" className={s.backButton} disabled={!isData && step === 1} onClick={() => goToStep(step - 1)}><span aria-hidden="true">‹</span>Back</button>
          <div className={s.nextThought}><b>Next</b><div>{(isData ? dataNext : nextCopy)[step - 1].slice(0, -1).map(line => <p key={line}>{line}</p>)}<p className={s.nextQuestion}>{(isData ? dataNext : nextCopy)[step - 1].at(-1)}</p></div></div>
          <div className={s.continueWrap}><button type="button" className={s.continueButton} disabled={isData && step === 4} aria-describedby={isData && step === 4 ? 'next-topic-status' : undefined} onClick={() => goToStep(step + 1)}>{!isData && step === 5 ? 'Continue to Data Representation' : isData && step === 4 ? 'Model - Coming soon' : 'Continue'}<Arrow/></button>{isData && step === 4 && <span id="next-topic-status">Next topic planned</span>}</div>
        </footer>
      </>}
    </article>
  </main>;
}
