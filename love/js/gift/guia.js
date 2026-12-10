(() => {
  'use strict';

  const voice = window.LCCupidoVoice;
  if (!voice) return;

  const lines = {
    product: 'Escolha um presente para começar. Se você escolher a Retrospectiva, eu te acompanho enquanto vocês viram uma história em tela.',
    selected: 'Retrospectiva escolhida. Vou juntar as suas respostas em histórias com fotos e a música de vocês. Vamos começar?',
    names: 'Pra colocar os nomes na abertura da Retrospectiva, me diz como você se chama e pra quem é o presente.',
    start: 'Agora me conta a data e a cidade do começo de vocês. Esses dados vão aparecer nas cenas do primeiro dia.',
    song: 'Qual é a música de vocês? Escolhe a que você quer ouvir junto com as fotos.',
    photos: 'Escolhe as fotos que contam a história de vocês. Arrasta pra mudar a ordem. A primeira aparece na capa.',
    letter: 'Com as fotos escolhidas, falta a parte que só você pode escrever. O que você quer dizer na carta?',
    secret: 'Me dá uma palavra que tenha a ver com vocês. Vou usar essa palavra no jogo da Retrospectiva. A pista fica a seu critério.',
    ready: 'Já dá pra assistir à Retrospectiva com as suas respostas. Abre a prévia e confere como ficaram as cenas antes de escolher o plano.',
  };

  let view;
  let automatic = false;

  function message(id, cfg) {
    const from = cfg?.couple?.from;
    const to = cfg?.couple?.to;
    const song = cfg?.song?.title;
    if (id === 'start' && from && to) {
      return from + ', vamos voltar ao início da sua história com ' + to + '. ' + lines.start;
    }
    if (id === 'song' && cfg?.start?.city?.name) {
      return 'O primeiro dia em ' + cfg.start.city.name + ' já entrou na história. ' + lines.song;
    }
    if (id === 'photos' && song) {
      return '«' + song + '» entrou na Retrospectiva. ' + lines.photos;
    }
    if (id === 'letter' && cfg?.photos?.length) {
      const count = cfg.photos.length;
      return (count === 1 ? 'A foto já está comigo. ' : 'Já tenho as ' + count + ' fotos. ') + lines.letter;
    }
    if (id === 'ready' && to) return 'A Retrospectiva de ' + to + ' está pronta pra ver. ' + lines.ready;
    return lines[id];
  }

  function speak() {
    if (view) voice.say(view.caption.textContent, 'retro-' + view.clip);
  }

  function hide() {
    voice.stop();
    if (!view) return;
    view.lead.hidden = false;
    view.panel.remove();
    view = null;
  }

  function show(section, id, config, pending) {
    hide();
    if (id !== 'product' && config?.product !== 'retro') return;
    const lead = section.querySelector('.cr-step__main .cr-lead');
    if (!lead || !lines[id]) return;

    const panel = document.createElement('div');
    panel.className = 'cr-cupido';
    const mascot = document.createElement('img');
    mascot.src = 'assets/img/mascote-suporte.webp';
    mascot.alt = '';
    mascot.width = 44;
    mascot.height = 44;

    const body = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = 'Cupido';
    const caption = document.createElement('p');
    caption.setAttribute('aria-live', 'polite');
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'cr-linkbtn';
    action.textContent = 'Ouvir o Cupido';
    const mute = document.createElement('button');
    mute.type = 'button';
    mute.className = 'cr-linkbtn';
    mute.textContent = 'Silenciar';
    mute.hidden = !automatic;
    action.addEventListener('click', () => {
      automatic = true;
      mute.hidden = false;
      speak();
    });
    mute.addEventListener('click', () => {
      automatic = false;
      voice.stop();
      mute.hidden = true;
      action.focus();
    });

    body.append(label, caption, action, mute);
    panel.append(mascot, body);
    lead.insertAdjacentElement('afterend', panel);
    lead.hidden = true;
    view = { panel, lead, caption, clip: id };
    if (id === 'product' && (config?.product || pending) === 'retro') {
      productSelected('retro');
    } else {
      caption.textContent = message(id, config);
      if (automatic) speak();
    }
  }

  function productSelected(product) {
    if (!view) return;
    view.clip = product === 'retro' ? 'selected' : 'product';
    view.caption.textContent = lines[view.clip];
    if (automatic) speak();
  }

  window.LCCupidoGuide = { show, productSelected };
})();
