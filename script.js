const expressionDisplay = document.getElementById("expression");
const previewDisplay = document.getElementById("preview");
const keys = document.querySelector(".keys");

const OPERATORS = ["+", "-", "*", "/"];
const SYMBOLS = { "+": "+", "-": "−", "*": "×", "/": "÷" };
const MAX_LENGTH = 40;

let expression = "";
let justEvaluated = false;

// ---------- Calculation ----------

// Solves an expression, doing × and ÷ before + and −
function calculate(input) {
  const complete = input.replace(/[+\-*/]+$/, ""); // ignore a trailing operator
  const tokens = complete.match(/(?<![\d.])-?\d+\.?\d*(?:e[+-]?\d+)?|[+\-*/]/g);
  if (!tokens) return null;

  const terms = [Number(tokens[0])];

  for (let i = 1; i < tokens.length; i += 2) {
    const operator = tokens[i];
    const number = Number(tokens[i + 1]);

    if (operator === "*") terms.push(terms.pop() * number);
    else if (operator === "/") terms.push(terms.pop() / number);
    else terms.push(operator === "-" ? -number : number);
  }

  const total = terms.reduce((sum, term) => sum + term, 0);

  // Rounding removes floating point noise such as 0.1 + 0.2 = 0.30000000000000004
  return Number.isFinite(total) ? Number(total.toPrecision(12)) : NaN;
}

// ---------- Display ----------

function format(text) {
  return text.replace(/(?<!e)[+\-*/]/g, (operator) => SYMBOLS[operator]);
}

function updateDisplay() {
  expressionDisplay.textContent = format(expression) || "0";
  expressionDisplay.scrollLeft = expressionDisplay.scrollWidth;

  // Show a live result once there is something to calculate
  const hasOperation = /[\d.][+\-*/]+\d/.test(expression);
  const result = hasOperation ? calculate(expression) : null;

  previewDisplay.classList.remove("error");

  if (result === null) previewDisplay.textContent = "";
  else if (Number.isNaN(result)) showError();
  else previewDisplay.textContent = `= ${format(String(result))}`;
}

function showError() {
  previewDisplay.textContent = "Cannot divide by zero";
  previewDisplay.classList.add("error");
}

// ---------- Input ----------

function addDigit(digit) {
  if (justEvaluated) expression = "";

  const currentNumber = expression.match(/[\d.]*$/)[0];
  if (currentNumber === "0") expression = expression.slice(0, -1); // no leading zeros

  expression += digit;
}

function addDecimal() {
  if (justEvaluated) expression = "";

  const currentNumber = expression.match(/[\d.]*$/)[0];
  if (currentNumber.includes(".")) return;

  expression += currentNumber ? "." : "0.";
}

function addOperator(operator) {
  const last = expression.slice(-1);

  // A minus may follow × or ÷ to make a negative number
  if (operator === "-" && (last === "*" || last === "/")) {
    expression += operator;
    return;
  }

  // Otherwise the new operator replaces any trailing one
  const base = expression.replace(/[+\-*/.]+$/, "");
  if (base || operator === "-") expression = base + operator;
}

function inputValue(value) {
  const isOperator = OPERATORS.includes(value);
  if (expression.length >= MAX_LENGTH && !justEvaluated) return;

  if (isOperator) addOperator(value);
  else if (value === ".") addDecimal();
  else addDigit(value);

  justEvaluated = false;
  updateDisplay();
}

function clearAll() {
  expression = "";
  justEvaluated = false;
  updateDisplay();
}

function deleteLast() {
  if (justEvaluated) return clearAll();

  expression = expression.slice(0, -1);
  updateDisplay();
}

function evaluate() {
  const result = calculate(expression);
  if (result === null) return;
  if (Number.isNaN(result)) return showError();

  expression = String(result);
  justEvaluated = true;
  updateDisplay();
}

const actions = { clear: clearAll, delete: deleteLast, equals: evaluate };

// ---------- Events ----------

keys.addEventListener("click", (event) => {
  const button = event.target.closest(".key");
  if (!button) return;

  const { value, action } = button.dataset;
  if (action) actions[action]();
  else inputValue(value);
});

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const aliases = { Enter: "=", Escape: "c", Delete: "c", x: "*", X: "*", ",": "." };
  const key = aliases[event.key] || event.key.toLowerCase();

  let selector;
  if (key === "=") selector = '[data-action="equals"]';
  else if (key === "c") selector = '[data-action="clear"]';
  else if (key === "backspace") selector = '[data-action="delete"]';
  else if (/^[0-9+\-*/.]$/.test(key)) selector = `[data-value="${key}"]`;
  else return;

  event.preventDefault();
  const button = keys.querySelector(selector);
  button.click();

  // Briefly animate the matching on-screen key
  button.classList.add("pressed");
  setTimeout(() => button.classList.remove("pressed"), 120);
});
