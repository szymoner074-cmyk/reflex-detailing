/* =========================================================
   Refleks Detailing – skrypt (strona demonstracyjna)
   Nic nie jest wysyłane. Dane użytkownika trafiają na stronę
   wyłącznie przez textContent.
   ========================================================= */
(function () {
  'use strict';

  /* Nazwy usług – zmień tutaj, jeśli zmieniasz teksty w index.html */
  var NAZWY_USLUG = {
    'wnetrze': 'Czyszczenie wnętrza',
    'korekta': 'Korekta lakieru',
    'zabezpieczenie': 'Zabezpieczenie lakieru',
    'nie-wiem': 'Jeszcze nie wiem'
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------- Menu mobilne ---------------- */
  function initMenu() {
    var toggle = document.querySelector('.nav-toggle');
    var list = document.getElementById('nav-lista');
    if (!toggle || !list) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      list.classList.toggle('is-open', open);
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    list.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' &&
          !e.target.closest('.site-header')) {
        setOpen(false);
      }
    });
  }

  /* ---------------- Wybór usługi -> formularz ---------------- */
  /* Karty usług to linki do #wycena. Przewinięcie robi sama przeglądarka
     (działa też bez JS); skrypt tylko wpisuje usługę w formularz
     i przenosi fokus na nagłówek wyceny. */
  function initUslugi() {
    var links = document.querySelectorAll('[data-select]');
    var select = document.getElementById('zakres');
    var status = document.getElementById('wybor-status');
    var naglowek = document.getElementById('wycena-tytul');
    if (!select) return;

    function zaznacz(value) {
      links.forEach(function (link) {
        var on = link.getAttribute('data-select') === value;
        if (on) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
        var card = link.closest('.service');
        if (card) card.classList.toggle('is-selected', on);
      });
    }

    links.forEach(function (link) {
      link.addEventListener('click', function () {
        var value = link.getAttribute('data-select');
        select.value = value;
        zaznacz(value);
        wyczyscBlad(select);
        if (status) status.textContent = 'Wybrana usługa: ' + NAZWY_USLUG[value];
        // Domyślna akcja linku przewija do #wycena; fokus ustawiamy po przewinięciu
        if (naglowek) {
          setTimeout(function () { naglowek.focus({ preventScroll: true }); }, 0);
        }
      });
    });

    // Zmiana w formularzu też podświetla odpowiednią kartę
    select.addEventListener('change', function () {
      zaznacz(select.value);
      if (status) status.textContent = select.value ? 'Wybrana usługa: ' + NAZWY_USLUG[select.value] : '';
    });
  }

  /* ---------------- Formularz wyceny ---------------- */
  function pokazBlad(field, msg) {
    var err = document.getElementById(field.id + '-blad');
    field.setAttribute('aria-invalid', 'true');
    if (err) err.textContent = msg;
  }
  function wyczyscBlad(field) {
    var err = document.getElementById(field.id + '-blad');
    field.removeAttribute('aria-invalid');
    if (err) err.textContent = '';
  }

  function sprawdzKontakt(v) {
    var email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var cyfry = v.replace(/[\s\-()]/g, '');
    var telefon = /^\+?\d{9,15}$/;
    return email.test(v) || telefon.test(cyfry);
  }

  function initFormularz() {
    var form = document.getElementById('formularz');
    var preview = document.getElementById('podglad');
    var previewTitle = document.getElementById('podglad-tytul');
    var edytuj = document.getElementById('edytuj');
    if (!form) return;

    var model = form.elements.model;
    var zakres = form.elements.zakres;
    var kontakt = form.elements.kontakt;

    function waliduj() {
      var bledy = [];
      var m = model.value.trim();
      var k = kontakt.value.trim();

      if (m.length < 2) { pokazBlad(model, 'Podaj model auta (co najmniej 2 znaki).'); bledy.push(model); }
      else wyczyscBlad(model);

      if (!zakres.value) { pokazBlad(zakres, 'Wybierz zakres prac.'); bledy.push(zakres); }
      else wyczyscBlad(zakres);

      if (!k) { pokazBlad(kontakt, 'Podaj e-mail lub numer telefonu.'); bledy.push(kontakt); }
      else if (!sprawdzKontakt(k)) { pokazBlad(kontakt, 'To nie wygląda na e-mail ani numer telefonu (9–15 cyfr).'); bledy.push(kontakt); }
      else wyczyscBlad(kontakt);

      return bledy;
    }

    // Błąd znika, gdy użytkownik poprawia pole
    [model, zakres, kontakt].forEach(function (f) {
      f.addEventListener(f.tagName === 'SELECT' ? 'change' : 'input', function () {
        if (f.getAttribute('aria-invalid') === 'true') wyczyscBlad(f);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();               // nic nie jest wysyłane
      var bledy = waliduj();
      if (bledy.length) {
        preview.hidden = true;
        bledy[0].focus();
        return;
      }
      preview.querySelector('[data-preview="model"]').textContent = model.value.trim();
      preview.querySelector('[data-preview="zakres"]').textContent = NAZWY_USLUG[zakres.value] || zakres.value;
      preview.querySelector('[data-preview="kontakt"]').textContent = kontakt.value.trim();
      preview.hidden = false;
      previewTitle.focus({ preventScroll: true });
      previewTitle.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
    });

    edytuj.addEventListener('click', function () {
      preview.hidden = true;
      model.focus();
    });
  }

  /* ---------------- Porównanie przed/po ----------------
     Sekcja #porownanie w index.html jest ukryta. Włącza się sama,
     gdy w atrybutach data-before-src i data-after-src są ścieżki
     do dwóch zdjęć (np. zdjecia/przed.jpg i zdjecia/po.jpg)
     i oba pliki poprawnie się wczytają. */
  function initPorownanie(section) {
    section = section || document.getElementById('porownanie');
    if (!section) return;
    var beforeSrc = (section.getAttribute('data-before-src') || '').trim();
    var afterSrc = (section.getAttribute('data-after-src') || '').trim();
    if (!beforeSrc || !afterSrc) return;             // brak zdjęć – komponent wyłączony

    var box = section.querySelector('[data-compare]');
    var imgBefore = section.querySelector('[data-compare-before]');
    var imgAfter = section.querySelector('[data-compare-after]');
    var handle = section.querySelector('[data-compare-handle]');

    function wczytaj(img, src, alt) {
      return new Promise(function (resolve, reject) {
        img.onload = resolve;
        img.onerror = reject;
        img.alt = alt;
        img.src = src;
      });
    }

    Promise.all([
      wczytaj(imgBefore, beforeSrc, section.getAttribute('data-before-alt') || 'Przed'),
      wczytaj(imgAfter, afterSrc, section.getAttribute('data-after-alt') || 'Po')
    ]).then(function () {
      section.hidden = false;
      podlacz();
    }, function () {
      section.hidden = true;                          // któryś plik się nie wczytał
    });

    var value = 50;

    function ustaw(v) {
      value = Math.max(0, Math.min(100, Math.round(v)));
      box.style.setProperty('--pos', value + '%');
      handle.setAttribute('aria-valuenow', String(value));
      handle.setAttribute('aria-valuetext', value + '% zdjęcia „przed”');
    }

    function zPozycji(clientX) {
      var r = box.getBoundingClientRect();
      ustaw(((clientX - r.left) / r.width) * 100);
    }

    function podlacz() {
      var ciagnie = false;
      ustaw(value);

      box.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        ciagnie = true;
        box.setPointerCapture(e.pointerId);
        zPozycji(e.clientX);
        handle.focus({ preventScroll: true });
      });
      box.addEventListener('pointermove', function (e) {
        if (ciagnie) zPozycji(e.clientX);
      });
      function koniec(e) {
        ciagnie = false;
        if (box.hasPointerCapture && box.hasPointerCapture(e.pointerId)) box.releasePointerCapture(e.pointerId);
      }
      box.addEventListener('pointerup', koniec);
      box.addEventListener('pointercancel', koniec);

      handle.addEventListener('keydown', function (e) {
        var krok = e.shiftKey ? 10 : 2;
        var nowa = null;
        switch (e.key) {
          case 'ArrowLeft': case 'ArrowDown': nowa = value - krok; break;
          case 'ArrowRight': case 'ArrowUp': nowa = value + krok; break;
          case 'PageDown': nowa = value - 10; break;
          case 'PageUp': nowa = value + 10; break;
          case 'Home': nowa = 0; break;
          case 'End': nowa = 100; break;
        }
        if (nowa !== null) {
          e.preventDefault();
          ustaw(nowa);
        }
      });
    }
  }

  initMenu();
  initUslugi();
  initFormularz();
  initPorownanie();

  /* Udostępnione tylko do testów komponentu porównania (np. z konsoli). */
  window.RefleksDemo = { initPorownanie: initPorownanie };
})();
