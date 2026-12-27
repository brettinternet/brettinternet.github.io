import { afterEach, beforeAll, expect, jest, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

import { setup } from './copy-code'

GlobalRegistrator.register()

beforeAll(() => {
  setup()
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  document.body.replaceChildren()
})

test('copies plain highlighted code and resets the button label', async () => {
  document.body.innerHTML = `
    <div class="group/codeblock">
      <button class="copy-btn hidden">Copy</button>
      <pre><span style="display:flex"><span>const answer = 42</span>\n</span><span style="display:flex"><span>console.log(answer)</span>\n</span></pre>
    </div>
  `
  const writeText = mock(() => Promise.resolve())
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  jest.useFakeTimers()

  document.dispatchEvent(new Event('DOMContentLoaded'))

  const copyBtn = document.querySelector('.copy-btn') as HTMLButtonElement
  expect(copyBtn.classList.contains('hidden')).toBe(false)

  copyBtn.click()
  await Promise.resolve()

  expect(writeText).toHaveBeenCalledWith(
    'const answer = 42\nconsole.log(answer)',
  )
  expect(copyBtn.textContent).toBe('Copied')

  jest.advanceTimersByTime(2000)
  expect(copyBtn.textContent).toBe('Copy')
})

test('ignores malformed code blocks without a pre or table', () => {
  document.body.innerHTML = `
    <div class="group/codeblock">
      <button class="copy-btn hidden">Copy</button>
    </div>
  `

  document.dispatchEvent(new Event('DOMContentLoaded'))

  const copyBtn = document.querySelector('.copy-btn') as HTMLButtonElement
  expect(copyBtn.classList.contains('hidden')).toBe(true)
})

test('copies titled code when its disclosure is collapsed', async () => {
  document.body.innerHTML = `
    <div class="group/codeblock">
      <details>
        <summary>Example</summary>
        <pre><span style="display:flex"><span>collapsed code</span>\n</span></pre>
      </details>
      <button class="copy-btn hidden">Copy</button>
    </div>
  `
  const blockGroup = document.querySelector(
    '.group\\/codeblock',
  ) as HTMLDivElement
  const details = blockGroup.querySelector('details') as HTMLDetailsElement
  const copyBtn = blockGroup.querySelector('.copy-btn') as HTMLButtonElement
  const writeText = mock(() => Promise.resolve())
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })

  expect(details.open).toBe(false)
  expect(copyBtn.parentElement).toBe(blockGroup)

  document.dispatchEvent(new Event('DOMContentLoaded'))
  expect(copyBtn.classList.contains('hidden')).toBe(false)

  copyBtn.click()
  await Promise.resolve()

  expect(writeText).toHaveBeenCalledWith('collapsed code')
})

test('copies table code without line numbers or a trailing newline', async () => {
  document.body.innerHTML = `
    <div class="group/codeblock">
      <button class="copy-btn hidden">Copy</button>
      <table><tbody><tr>
        <td><pre>1\n2\n</pre></td>
        <td><pre>alpha\nbeta\n</pre></td>
      </tr></tbody></table>
    </div>
  `
  const writeText = mock(() => Promise.resolve())
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  jest.useFakeTimers()

  document.dispatchEvent(new Event('DOMContentLoaded'))
  const copyBtn = document.querySelector('.copy-btn') as HTMLButtonElement

  copyBtn.click()
  await Promise.resolve()

  expect(writeText).toHaveBeenCalledWith('alpha\nbeta')
})

const codeMarkupCases = [
  {
    name: 'flex lines with line numbers',
    markup:
      '<pre><span style="display:flex"><span style="user-select:none">1</span><span>alpha</span>\n</span><span style="display:flex"><span style="user-select:none">2</span><span>beta</span>\n</span></pre>',
    expected: 'alpha\nbeta',
  },
  {
    name: 'data-line elements',
    markup:
      '<pre><span data-line>alpha</span><span data-line>beta</span></pre>',
    expected: 'alpha\nbeta',
  },
  {
    name: 'ln elements',
    markup:
      '<pre><span class="ln">1</span>alpha\n<span class="ln">2</span>beta\n</pre>',
    expected: 'alpha\nbeta',
  },
  {
    name: 'plain preformatted text',
    markup: '<pre>alpha\nbeta\n</pre>',
    expected: 'alpha\nbeta',
  },
  {
    name: 'table cell without a pre element',
    markup:
      '<table><tbody><tr><td><pre>1\n2\n</pre></td><td>alpha\nbeta\n</td></tr></tbody></table>',
    expected: 'alpha\nbeta',
  },
]

for (const { name, markup, expected } of codeMarkupCases) {
  test(`copies code from ${name}`, async () => {
    document.body.innerHTML = `
      <div class="group/codeblock">
        <button class="copy-btn hidden">Copy</button>
        ${markup}
      </div>
    `
    const writeText = mock(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    jest.useFakeTimers()

    document.dispatchEvent(new Event('DOMContentLoaded'))
    const copyBtn = document.querySelector('.copy-btn') as HTMLButtonElement

    copyBtn.click()
    await Promise.resolve()

    expect(writeText).toHaveBeenCalledWith(expected)
  })
}

test('falls back to execCommand and removes the temporary textarea', async () => {
  document.body.innerHTML = `
    <div class="group/codeblock">
      <button class="copy-btn hidden">Copy</button>
      <pre><span style="display:flex"><span>fallback code</span>\n</span></pre>
    </div>
  `
  const writeText = mock(() => Promise.reject(new Error('Clipboard denied')))
  const execCommand = mock(() => {
    expect(
      (document.querySelector('textarea') as HTMLTextAreaElement).value,
    ).toBe('fallback code')
    return true
  })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    value: execCommand,
  })
  jest.useFakeTimers()

  document.dispatchEvent(new Event('DOMContentLoaded'))
  const copyBtn = document.querySelector('.copy-btn') as HTMLButtonElement

  copyBtn.click()
  await Promise.resolve()

  expect(writeText).toHaveBeenCalledWith('fallback code')
  expect(execCommand).toHaveBeenCalledWith('copy')
  expect(document.querySelector('textarea')).toBeNull()
  expect(copyBtn.textContent).toBe('Copied')

  jest.advanceTimersByTime(2000)
  expect(copyBtn.textContent).toBe('Copy')
})

test('reports failure when execCommand returns false', async () => {
  document.body.innerHTML = `
    <div class="group/codeblock">
      <button class="copy-btn hidden">Copy</button>
      <pre><span style="display:flex"><span>fallback code</span>\n</span></pre>
    </div>
  `
  const writeText = mock(() => Promise.reject(new Error('Clipboard denied')))
  const execCommand = mock(() => false)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    value: execCommand,
  })
  jest.useFakeTimers()

  document.dispatchEvent(new Event('DOMContentLoaded'))
  const copyBtn = document.querySelector('.copy-btn') as HTMLButtonElement

  copyBtn.click()
  await Promise.resolve()

  expect(execCommand).toHaveBeenCalledWith('copy')
  expect(document.querySelector('textarea')).toBeNull()
  expect(copyBtn.textContent).toBe('Failed')
})
