// tweaks.jsx — Tweaks panel UI for the portfolio.
// Reads window.TWEAK_DEFAULTS (parsed by host on edit), feeds window.applyTweaks().

(function () {
  const { useEffect } = React;

  function App() {
    const [t, setTweak] = useTweaks(window.TWEAK_DEFAULTS);

    // Push every change into the page
    useEffect(() => {
      if (typeof window.applyTweaks === 'function') window.applyTweaks(t);
    }, [t.accentHue, t.cursorStyle, t.marqueeSpeed, t.smoothScroll, t.showFloatingPreview, t.marqueeText]);

    return (
      <TweaksPanel title="Tweaks">
        <TweakSection label="Theme" />
        <TweakSlider
          label="Accent hue"
          value={t.accentHue}
          min={0} max={360} step={1} unit="°"
          onChange={(v) => setTweak('accentHue', v)}
        />

        <TweakSection label="Cursor" />
        <TweakRadio
          label="Style"
          value={t.cursorStyle}
          options={['dot', 'ring', 'off']}
          onChange={(v) => setTweak('cursorStyle', v)}
        />
        <TweakToggle
          label="Floating preview"
          value={t.showFloatingPreview}
          onChange={(v) => setTweak('showFloatingPreview', v)}
        />

        <TweakSection label="Motion" />
        <TweakToggle
          label="Smooth scroll"
          value={t.smoothScroll}
          onChange={(v) => setTweak('smoothScroll', v)}
        />
        <TweakSlider
          label="Marquee speed"
          value={t.marqueeSpeed}
          min={8} max={80} step={1} unit="s"
          onChange={(v) => setTweak('marqueeSpeed', v)}
        />

        <TweakSection label="Content" />
        <TweakText
          label="Marquee name"
          value={t.marqueeText}
          onChange={(v) => setTweak('marqueeText', v)}
        />
      </TweaksPanel>
    );
  }

  const root = document.createElement('div');
  document.body.appendChild(root);
  ReactDOM.createRoot(root).render(<App />);
})();
