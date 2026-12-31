<p align="center">
  <img width="100%" src="https://repository-images.githubusercontent.com/1355479007/ab1dac8d-31d4-484e-a87e-910eec4788df" alt="Keyboard Test · Anan Island pixel art">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Built%20with-HTML-32699a?style=flat-square&amp;labelColor=1e3553" alt="Built with · HTML">
  <img src="https://img.shields.io/badge/Layouts-87%20%C2%B7%20104%20%C2%B7%20108-137768?style=flat-square&amp;labelColor=1e3553" alt="Layouts · 87 / 104 / 108 keys">
</p>

<p align="center">
  <strong><a href="https://game.anan666.cn/Keyboard-Test/">Try it</a> · <a href="#user-content-guide">Guide</a> · <a href="keyboard-tester.html">Source</a> · <a href="LICENSE">License</a> · <a href="https://github.com/Anan-up#user-content-01-studio">Anan Island</a></strong><br>
  <sub>English · <a href="README_Simplified_Chinese.md">Simplified Chinese</a> · <a href="README_Classical_Chinese.md">Traditional Chinese</a></sub>
</p>

<a name="guide"></a>

# Keyboard Test

Check individual keys, test combinations and track your keypress rate. The tester runs offline in a browser without installation. It keeps results in memory and sends no keystrokes over the network.

**[Download the HTML file](https://github.com/Anan-up/Keyboard-Test/releases/download/v0.2.1/keyboard-tester.html)** · [Offline ZIP](https://github.com/Anan-up/Keyboard-Test/releases/download/v0.2.1/Keyboard-Test-v0.2.1.zip) · [v0.2.1 release notes](https://github.com/Anan-up/Keyboard-Test/releases/tag/v0.2.1)

Open `keyboard-tester.html` in your browser. If you chose the ZIP, extract it first. The interface is in Simplified Chinese.

## What's new in v0.2.1

- When the browser reports Shift without a side (for example, an empty `code` and `location` 0), the tester highlights right Shift and marks it as inferred (推定). This cannot confirm which physical Shift key you pressed.
- Shift now registers after you use Tab to focus a control. Shift+Tab still moves focus back.

## What's new in v0.2

- Switch between 87, 104 and 108 keys without losing coverage. The full layout now includes four media keys missing in v0.1.
- See how many keys register together, filter automatic repeats and pause testing to use shortcuts.
- Resetting while holding a key no longer leaves a false highlight or causes the next Enter press to reset the test again.
- The keyboard fits smaller screens with horizontal scrolling, follows your system theme and stops redrawing once the chart is idle.

## Test your keyboard

1. Choose the layout closest to your keyboard. **108 keys** (default) adds mute, volume down, volume up and play/pause to the **104-key** layout. Choose **87 keys** for a keyboard without a number pad.
2. Press the physical keys. Untested keys start light, held keys turn **blue** and released keys stay **light blue**. Switching layouts preserves your results and recalculates coverage for the visible keys.
3. Pause testing to use your usual shortcuts, then resume. **Reset** clears the statistics, graph and key highlights. When the page loses focus, it releases held keys on screen and keeps your test history.

## Read the results

| Metric | What it measures |
| --- | --- |
| Keys tested | Distinct keys tested in the selected layout, out of all keys in that layout. |
| Held keys | How many keys are down together now and the highest count so far. |
| Total triggers | Every `keydown` received during testing, including unmapped keys. Automatic repeats count by default. Turning them off excludes future repeats from the total and APM. |
| APM | Actions per minute, estimated from the last second’s trigger count × 60. The peak updates on each trigger. The chart samples every 0.5 seconds over the last 60 seconds. |
| Last key | The browser’s raw `code` and `location`. The tester checks `location` first, then a side-specific `code`. If neither identifies a side, only Shift is inferred as right. Other modifiers stay unassigned. |

Lock indicators depend on what the browser reports for Caps Lock, Num Lock and Scroll Lock. The system or browser may intercept media keys, Print Screen or shortcuts. A missing event alone does not prove a hardware fault.

## Quick checks

- Hold **A** and **S**, then release **A**. Only **S** stays blue. The held count drops from two to one.
- Hold **A**, click **Reset**, then release **A**. Coverage should remain zero with no key highlighted.

Developers can run the optional [browser regression tests](tests/keyboard-tester.test.cjs) with Node.js and Playwright. The setup commands are at the top of the file.

![Keyboard Test screenshot](Keyboard-Test.png)

## License

[MIT](LICENSE)
