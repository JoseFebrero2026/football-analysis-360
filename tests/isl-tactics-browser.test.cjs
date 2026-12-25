const test = require('node:test'),
  assert = require('node:assert/strict');
const { chrome, withPage } = require('./helpers/browser.cjs');
test(
  'ISL · posición de salida, cambio de grupo y retorno a la ficha habitual en móvil',
  { skip: !chrome, timeout: 50000 },
  async () =>
    withPage('progresion-isl.html?role=L&pid=189623', async ({ send, evaluate, wait }) => {
      await send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 880,
        mobile: true,
        deviceScaleFactor: 1,
      });
      await wait('!!document.querySelector("[data-slot=RW]")');
      assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
      assert.equal(await evaluate('document.querySelectorAll("#detail tbody tr").length'), 8);
      await evaluate('document.querySelector("[data-slot=RW]").click()');
      assert.equal(await evaluate('document.querySelector("#role").value'), 'W');
      assert.equal(await evaluate('document.querySelector("#usage").disabled'), true);
      assert.equal(await evaluate('document.querySelectorAll("#detail tbody tr").length'), 1);
      assert.match(await evaluate('document.querySelector("#detail").textContent'), /Extremo derecho/);
      assert.match(await evaluate('document.querySelector("#bio").textContent'), /67 minutos/);
      await evaluate('document.querySelector("#agreement").click()');
      assert.match(await evaluate('document.querySelector("#back").href'), /role=L&pid=189623/);
      await evaluate('document.querySelector("#back").click()');
      await wait('document.querySelector("#name")?.textContent.includes("Carvalho")');
      assert.equal(await evaluate('document.querySelector("#positionPicker").value'), 'L');
      await evaluate(
        'document.querySelector("#positionPicker").value="M";document.querySelector("#positionPicker").dispatchEvent(new Event("change"))',
      );
      assert.equal(
        await evaluate('document.querySelector("[data-role=M]").getAttribute("aria-pressed")'),
        'true',
      );
    }),
);
