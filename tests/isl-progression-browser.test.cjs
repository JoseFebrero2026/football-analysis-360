const test = require('node:test'),
  assert = require('node:assert/strict');
const { chrome, withPage } = require('./helpers/browser.cjs');
test(
  'ISL · el perfil y el puesto se conservan al buscar, cambiar de escala o volver a scouting',
  { skip: !chrome, timeout: 45000 },
  async () =>
    withPage('progresion-isl.html?role=C&pid=233498', async ({ wait, send, evaluate }) => {
      await wait('!!document.querySelector("#standing")');
      const select = (id, v) =>
        evaluate(
          'document.getElementById("' +
            id +
            '").value="' +
            v +
            '";document.getElementById("' +
            id +
            '").dispatchEvent(new Event("change"))',
        );
      assert.match(await evaluate('document.querySelector("#standing").textContent'), /Puesto 2 de 42/);
      await select('club', 'FCG');
      await select('rate', '0');
      assert.equal(await evaluate('document.querySelectorAll("#plot circle").length'), 42);
      assert.match(await evaluate('document.querySelector("#standing").textContent'), /Puesto 2 de 42/);
      await select('club', '');
      for (const width of [390, 1194]) {
        await send('Emulation.setDeviceMetricsOverride', {
          width,
          height: 900,
          mobile: true,
          deviceScaleFactor: 1,
        });
        for (const role of 'KLCMAWD') {
          await select('role', role);
          assert.equal(await evaluate('document.querySelector("#rankLabel").offsetHeight===0'), role === 'K');
          assert.ok(await evaluate('document.querySelectorAll("#list tbody tr").length>1'));
          assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'), role + ' ' + width);
        }
      }
      await select('role', 'M');
      await select('ref', '9');
      await select('range', '3');
      assert.equal(await evaluate('document.querySelector("#min").value'), '90');
      await select('range', '0');
      await select('ref', '0');
      await evaluate(
        'document.querySelector("#search").value="Vallejo";document.querySelector("#search").dispatchEvent(new Event("input"))',
      );
      assert.match(await evaluate('document.querySelector("#standing").textContent'), /Puesto 10 de 43/);
      await evaluate('document.querySelector("#back").click()');
      await wait('document.querySelector("#name")?.textContent.includes("Vallejo")');
      assert.match(await evaluate('document.querySelector("#progression").href'), /role=M&pid=233500/);
    }),
);
