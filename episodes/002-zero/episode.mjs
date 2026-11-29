// Story 002 · Zero (soulmate timers). Structured spec: voices + build read this.
// timer values: seconds or '3d', '2d23h', '47y', '0:00:10'; objects { from, to, dur } animate,
// { s, tick: true } counts down live. Counter ticket uses text keys.

const NAVY = '#2E3F66';
const KAI = { body: 'tall', hair: 'messy', hairColor: '#6B4A35', outfit: NAVY, tie: '#3B8F5A' };

export default {
  id: '002-zero',
  title: "What if your soulmate timer hit zero… but hers still said 3 days?",
  screenTitle: 'What if your soulmate timer hit zero… but hers said 3 days?',
  voices: {
    narrator: { kokoro: 'am_adam' },
    kai: { kokoro: 'am_adam' },
    saya: { kokoro: 'af_bella' },
    jun: { kokoro: 'am_fenrir' },
    sora: { kokoro: 'am_liam' },
  },
  cast: {
    kai: { name: 'Kai', kit: KAI },
    kaihat: { name: 'Kai (hat)', kit: { ...KAI, hat: '#E0566F' } },
    saya: { name: 'Saya', kit: { body: 'tall', hair: 'long', hairColor: '#1F1B24', clip: '#F4F1E8', outfit: NAVY, tie: '#E0566F', skirt: true } },
    jun: { name: 'Jun', kit: { body: 'tall', hair: 'buzz', hairColor: '#2C2230', glasses: true, outfit: NAVY, tie: '#3B8F5A', skin: '#F6D2B8' } },
    sora: { name: 'Sora', kit: { body: 'tall', hair: 'buzz', hairColor: '#E8C872', outfit: NAVY, tie: '#3B8F5A' } },
  },
  speakers: { narrator: 'Kai', kai: 'Kai', saya: 'Saya', jun: 'Jun', sora: 'Sora' },
  music: {
    part1: [
      { file: 'Wholesome.mp3', from: 'zero', to: 'class', volume: 0.24, fadeIn: 0.6, fadeOut: 1.4 },
      { file: 'Bathed_in_the_Light.mp3', from: 'umbrella', to: 'umbrella', volume: 0.3, fadeIn: 1.0, fadeOut: 1.5, lead: 0.6, mediaStart: 4 },
    ],
    part2: [
      { file: 'Somewhere_Sunny.mp3', from: 'chart', to: 'tired', volume: 0.24, fadeIn: 0.6, fadeOut: 1.4 },
      { file: 'Gymnopedie_No_1.mp3', from: 'sora', to: 'sora', volume: 0.34, fadeIn: 1.0, fadeOut: 1.5, lead: 0.6, mediaStart: 3 },
    ],
    part3: [
      { file: 'Enchanted_Valley.mp3', from: 'lanterns', to: 'lanterns', volume: 0.3, fadeIn: 0.6, fadeOut: 1.4, mediaStart: 4 },
      { file: 'Comfortable_Mystery_4.mp3', from: 'festival', to: 'festival', volume: 0.3, fadeIn: 0.8, fadeOut: 1.5, lead: 0.5 },
    ],
    part4: [
      { file: 'Gymnopedie_No_1.mp3', from: 'stop', to: 'stop', volume: 0.34, fadeIn: 0.8, fadeOut: 1.4, mediaStart: 3 },
      { file: 'Bathed_in_the_Light.mp3', from: 'morning', to: 'morning', volume: 0.3, fadeIn: 0.8, fadeOut: 2.0, lead: 0.8, mediaStart: 4 },
    ],
  },



  // ───────────────────────── PART 1 · Zero ─────────────────────────
  part1: [
    {
      id: 'zero', set: 'busstop', mood: 'day',
      counter: { label: 'HER TIMER', text: '3 DAYS' },
      actors: { kai: { x: -0.5, z: 0.8, timer: 0 }, saya: { x: 0.6, z: 0.6, timer: '3d' } },
      beats: [
        { say: 'narrator', text: 'Your timer just hit zero.', shot: 'close:kai', face: { kai: 'stunned', saya: 'neutral' }, label: '7:41 AM' },
        { say: 'narrator', text: 'Everyone gets one at sixteen. A little clock above your head. It counts down to the moment you meet your soulmate.', shot: 'two' },
        { say: 'narrator', text: 'Yours hit zero at seven forty-one this morning. At a bus stop. When you crashed into a girl.', shot: 'wide', face: { kai: 'nervous' } },
        { say: 'saya', text: 'You dropped this.', shot: 'close:saya', cut: true, face: { saya: 'happy' }, pose: { saya: 'hold' } },
        { say: 'narrator', text: 'Saya. Class president. Perfect grades. Perfect hair. Perfect smile.', shot: 'two', pose: { saya: 'down' } },
        { say: 'narrator', text: 'You looked up at her timer. It had to say zero too.', shot: 'close:kai', cut: true, face: { kai: 'hopeful' } },
        { hold: 1.0, shot: 'close:saya', cut: true, face: { saya: 'neutral' } },
        { say: 'narrator', text: 'It said three days.', shot: 'close:kai', cut: true, face: { kai: 'shocked' } },
        { say: 'narrator', text: 'Yours says zero. Hers says three days. That is not supposed to happen.', shot: 'two', face: { kai: 'stunned' } },
      ],
    },
    {
      id: 'class', set: 'classroom', mood: 'day',
      counter: { label: 'HER TIMER', text: '3 DAYS' },
      actors: {
        kai: { x: -0.6, z: 0.6, timer: 0 }, kaihat: { x: -0.6, z: 0.6, timer: 0, hidden: true },
        jun: { x: -1.8, z: 0.95, timer: '47y' }, saya: { x: 1.0, z: 0.5, timer: '3d' },
      },
      beats: [
        { say: 'jun', text: "Bro. You're at zero. Who is it?", shot: 'two:kai,jun', face: { jun: 'shocked', kai: 'nervous' } },
        { say: 'kai', text: "Nobody. It's broken.", shot: 'close:kai', cut: true, face: { kai: 'nervous' } },
        { say: 'narrator', text: "Timers don't break. Everybody knows that.", shot: 'two:kai,jun', face: { kai: 'crushed' } },
        { say: 'jun', text: "I've got forty-seven years. I'm relaxed.", shot: 'close:jun', cut: true, face: { jun: 'deadpan' } },
        { hold: 0.8, shot: 'close:kaihat', cut: true, hide: ['kai'], show: ['kaihat'], face: { kaihat: 'proud' }, label: 'PLAN: HAT' },
        { say: 'narrator', text: 'You tried a hat. The timer floated above the hat.', shot: 'close:kaihat', face: { kaihat: 'crushed' } },
        { say: 'saya', text: "Your timer's at zero. Congratulations. She's lucky.", shot: 'two:kai,saya', cut: true, hide: ['kaihat'], show: ['kai'], face: { saya: 'happy', kai: 'stunned' }, move: { saya: { x: 0.5, z: 0.6, dur: 0.01 } } },
        { say: 'narrator', text: "She didn't know it was her. Or she was very good at pretending.", shot: 'close:saya', face: { saya: 'lookaway' } },
        { say: 'narrator', text: 'She bought strawberry milk. She made a tiny face when she drank it. Nobody noticed. You noticed.', shot: 'close:saya', face: { saya: 'squint', kai: 'happy' }, label: 'STRAWBERRY MILK' },
      ],
    },
    {
      id: 'umbrella', set: 'busstop', mood: 'sunset',
      counter: { label: 'HER TIMER', text: '2D 23H' },
      actors: { kai: { x: -0.4, z: 0.8, timer: 0 }, saya: { x: 0.45, z: 0.75, timer: '2d23h' } },
      beats: [
        { say: 'narrator', text: 'That afternoon, it rained. She shared her umbrella. Your shoulders touched. You watched her timer the whole way.', shot: 'two', face: { kai: 'happy', saya: 'neutral' }, pose: { saya: 'hold' } },
        { say: 'saya', text: 'Can I tell you a secret? I hate strawberry milk.', shot: 'close:saya', cut: true, face: { saya: 'sad' }, pose: { saya: 'down' } },
        { say: 'kai', text: 'Then why do you buy it?', shot: 'close:kai', cut: true, face: { kai: 'suspicious' } },
        { say: 'saya', text: 'Because everyone expects me to.', shot: 'close:saya', cut: true, face: { saya: 'happy' } },
        { hold: 1.1, shot: 'close:saya', timer: { saya: { from: '2d23h', to: '5d', dur: 0.8 } }, counter: { text: '5 DAYS', delay: 0.6 }, face: { saya: 'neutral' } },
        { say: 'narrator', text: 'And her timer went up.', shot: 'close:kai', cut: true, face: { kai: 'shocked' } },
        { say: 'narrator', text: 'Timers never go up.', shot: 'two', face: { kai: 'stunned' } },
        { hold: 2.6, shot: 'two', endCard: { line: 'Why did her timer go UP?', next: 'PART 2 →' } },
      ],
    },
  ],

  // ───────────────────────── PART 2 · Up and Down ─────────────────────────
  part2: [
    {
      id: 'chart', set: 'classroom', mood: 'day',
      counter: { label: 'HER TIMER', text: '5 DAYS' },
      actors: { kai: { x: -0.6, z: 0.6, timer: 0 }, jun: { x: -1.8, z: 0.95, timer: '47y' }, saya: { x: 1.0, z: 0.5, timer: '5d' } },
      beats: [
        { say: 'narrator', text: 'So you did what any normal person would do. You made a chart.', shot: 'two:kai,jun', overlay: 'chart', face: { kai: 'determined' } },
        { say: 'jun', text: "Bro. That's a crime chart.", shot: 'two:kai,jun', overlay: 'chart', face: { jun: 'deadpan' } },
        { say: 'narrator', text: 'Day one. She gave the class speech. Perfect. Her timer went up a day.', shot: 'board', cut: true, move: { saya: { x: 1.55, z: -3.0, dur: 0.01 } }, face: { saya: 'happy' }, timer: { saya: { from: '5d', to: '6d', dur: 0.8 } }, counter: { text: '6 DAYS', delay: 0.8 }, label: 'DAY 1' },
        { say: 'narrator', text: 'Day two. She tripped on the stairs and laughed. A real laugh. It went down a day.', shot: 'close:saya', cut: true, move: { saya: { x: 1.0, z: 0.5, dur: 0.01 } }, face: { saya: 'excited' }, timer: { saya: { from: '6d', to: '5d', dur: 0.8 } }, counter: { text: '5 DAYS', delay: 0.8 }, label: 'DAY 2' },
        { say: 'narrator', text: 'Her real laugh is a snort. She hates it. Her timer loves it.', shot: 'close:saya', face: { saya: 'tearyhappy' } },
      ],
    },
    {
      id: 'earbuds', set: 'busstop', mood: 'day',
      counter: { label: 'HER TIMER', text: '4 DAYS' },
      actors: { kai: { x: -0.4, z: 0.8, timer: 0 }, saya: { x: 0.45, z: 0.75, timer: '4d' } },
      beats: [
        { say: 'saya', text: "Do you want to listen? It's… not a perfect song.", shot: 'close:saya', face: { saya: 'hopeful' }, pose: { saya: 'hold' } },
        { say: 'narrator', text: 'It was a terrible song. You listened to it twice. Down a day.', shot: 'two', face: { kai: 'happy', saya: 'happy' }, pose: { saya: 'down' }, timer: { saya: { from: '4d', to: '3d', dur: 0.8 } }, counter: { text: '3 DAYS', delay: 1.2 } },
      ],
    },
    {
      id: 'tired', set: 'classroom', mood: 'sunset',
      counter: { label: 'HER TIMER', text: '3 DAYS' },
      actors: { kai: { x: -0.5, z: 0.6, timer: 0 }, saya: { x: 0.6, z: 0.6, timer: '3d' }, jun: { x: -2.2, z: 0.3, timer: '47y' } },
      beats: [
        { say: 'saya', text: 'Can I tell you something? Being perfect is so tiring.', shot: 'close:saya', face: { saya: 'sad' } },
        { say: 'saya', text: "My mum says a president can't have a bad day.", shot: 'close:saya', face: { saya: 'lookaway' } },
        { say: 'kai', text: 'You can have a bad day with me. I have them all the time. Look at my hair.', shot: 'close:kai', cut: true, face: { kai: 'grin' } },
        { hold: 1.0, shot: 'close:saya', cut: true, face: { saya: 'excited' }, timer: { saya: { from: '3d', to: '1d6h', dur: 0.8 } }, counter: { text: '1D 6H', delay: 0.6 } },
        { say: 'narrator', text: 'Down again.', shot: 'two:kai,saya', face: { kai: 'happy', saya: 'happy' } },
        { say: 'jun', text: "I still have forty-seven years. Nobody asked. I'm relaxed.", shot: 'close:jun', cut: true, face: { jun: 'deadpan' } },
      ],
    },
    {
      id: 'sora', set: 'classroom', mood: 'day',
      counter: { label: 'HER TIMER', text: '1D 6H' },
      actors: { kai: { x: -0.7, z: 0.6, timer: 0 }, saya: { x: 0.5, z: 0.6, timer: '1d6h' }, sora: { x: 4.6, z: -3.2, timer: '2d' } },
      beats: [
        { say: 'narrator', text: 'Then you saw Sora. Vice president. Even more perfect than her.', shot: 'door', cut: true, move: { sora: { x: 1.5, z: 0.4, dur: 2.0 } }, face: { sora: 'happy' } },
        { say: 'narrator', text: 'His timer said two days. Hers said one day, six hours. Close enough to make your stomach hurt.', shot: 'two:saya,sora', face: { saya: 'neutral' } },
        { hold: 0.8, shot: 'close:kai', cut: true, face: { kai: 'crushed' } },
        { say: 'saya', text: 'Everyone says my timer is counting down to Sora.', shot: 'close:saya', cut: true, face: { saya: 'lookaway' } },
        { say: 'saya', text: 'The festival is in two days. My timer ends at the festival.', shot: 'close:saya', face: { saya: 'sad' } },
        { say: 'narrator', text: 'You checked your own timer. Still zero. Still no help at all.', shot: 'close:kai', cut: true, face: { kai: 'crushed' } },
        { hold: 2.6, shot: 'close:kai', face: { kai: 'stunned' }, endCard: { line: 'Is her soulmate someone else?', next: 'PART 3 →' } },
      ],
    },
  ],

  // ───────────────────────── PART 3 · Seen ─────────────────────────
  part3: [
    {
      id: 'lanterns', set: 'classroom', mood: 'sunset',
      counter: { label: 'HER TIMER', text: '1 DAY' },
      actors: { kai: { x: -0.6, z: 0.6, timer: 0 }, saya: { x: 0.5, z: 0.6, timer: '1d' }, sora: { x: 1.7, z: 0.4, timer: '2d' }, jun: { x: -1.9, z: 0.95, timer: '47y' } },
      beats: [
        { say: 'narrator', text: 'You decided to be a good person. It was the worst decision of your life.', shot: 'close:kai', face: { kai: 'determined' } },
        { say: 'narrator', text: 'If Sora was her soulmate, you would help. Even if it hurt.', shot: 'close:kai', face: { kai: 'sad' } },
        { say: 'narrator', text: "You hung lanterns with her. You held the ladder. You didn't say anything you meant.", shot: 'two:kai,saya', face: { saya: 'happy', kai: 'happy' }, pose: { kai: 'up' } },
        { say: 'narrator', text: "But with Sora, her timer didn't move. Not up. Not down. Just… stuck.", shot: 'two:saya,sora', pose: { kai: 'down' }, face: { saya: 'neutral', sora: 'happy' } },
        { say: 'narrator', text: "And Sora's timer only moved when the quiet girl from the library club walked in.", shot: 'close:sora', cut: true, face: { sora: 'smitten' }, timer: { sora: { from: '2d', to: '1d', dur: 1.6 } } },
        { say: 'sora', text: 'Is my tie straight? Be honest.', shot: 'close:sora', face: { sora: 'nervous' } },
        { say: 'narrator', text: 'Sora was not perfect either. He was just better at hiding it.', shot: 'two:saya,sora' },
        { say: 'jun', text: "Bro. I read a book. Don't make it weird.", shot: 'two:kai,jun', cut: true, face: { jun: 'deadpan', kai: 'suspicious' }, pose: { jun: 'hold' } },
        { say: 'jun', text: "A timer doesn't count to when you meet your soulmate. It counts to when your soulmate truly sees you.", shot: 'two:kai,jun', overlay: 'book' },
        { say: 'narrator', text: 'Not meets. Sees.', shot: 'close:kai', cut: true, face: { kai: 'stunned' }, pose: { jun: 'down' } },
        { say: 'narrator', text: 'Your timer hit zero at the bus stop because you saw her. The real her. The tiny strawberry milk face.', shot: 'close:kai', face: { kai: 'hopeful' } },
        { say: 'narrator', text: 'Hers goes up every time she hides.', shot: 'two:kai,saya' },
        { say: 'narrator', text: "Which meant Sora wasn't the answer. And the festival was tomorrow.", shot: 'close:kai', cut: true, face: { kai: 'determined' } },
      ],
    },
    {
      id: 'festival', set: 'riverside', mood: 'night',
      counter: { label: 'HER TIMER', text: '0:00:10' },
      actors: { kai: { x: -1.7, z: 1.0, timer: 0 }, saya: { x: 0.3, z: 0.5, timer: 10 }, sora: { x: 1.2, z: 0.4, timer: '1d' } },
      beats: [
        { say: 'kai', text: 'Jun. Where is she?', shot: 'close:kai', face: { kai: 'nervous' }, label: 'FESTIVAL NIGHT' },
        { say: 'narrator', text: 'Festival night. Ten seconds left on her timer. She was standing next to Sora.', shot: 'two:saya,sora', face: { saya: 'neutral', sora: 'happy' } },
        { say: 'narrator', text: 'Nine. Eight.', shot: 'close:saya', cut: true, timer: { saya: { s: 9, tick: true } }, counter: { text: '0:00:09' }, face: { saya: 'nervous' } },
        { hold: 0.9, shot: 'close:saya', face: { saya: 'sad' }, timer: { saya: 7 }, counter: { text: '0:00:07' } },
        { say: 'narrator', text: 'Seven.', shot: 'close:kai', cut: true, face: { kai: 'stunned' } },
        { hold: 1.2, shot: 'wide', cut: true, move: { saya: { x: 5.5, z: 0.6, dur: 1.1 } }, face: { saya: 'cry' } },
        { say: 'narrator', text: 'Six.', shot: 'close:sora', cut: true, timer: { saya: 6 }, counter: { text: '0:00:06' }, face: { sora: 'shocked' } },
        { hold: 2.6, shot: 'close:kai', face: { kai: 'determined' }, endCard: { line: 'Why did she run?', next: 'PART 4 →' } },
      ],
    },
  ],

  // ───────────────────────── PART 4 · Seen by You ─────────────────────────
  part4: [
    {
      id: 'stop', set: 'busstop', mood: 'night',
      counter: { label: 'HER TIMER', text: '0:00:06' },
      actors: { kai: { x: -1.8, z: 1.0, timer: 0 }, saya: { x: 0.5, z: 0.7, timer: 6 } },
      beats: [
        { say: 'narrator', text: 'You found her at the bus stop. Where it started.', shot: 'wide', move: { kai: { x: -0.4, z: 0.8, dur: 1.6 } }, face: { saya: 'sad', kai: 'sad' } },
        { say: 'narrator', text: 'Her perfect bun was falling apart. She was holding a can of coffee. Not strawberry milk.', shot: 'close:saya', face: { saya: 'sad' }, pose: { saya: 'hold' } },
        { say: 'kai', text: "You don't like strawberry milk.", shot: 'two', face: { kai: 'neutral' } },
        { say: 'saya', text: 'I hate it. I like coffee. Black. Like an old man.', shot: 'close:saya', cut: true, face: { saya: 'happy' }, pose: { saya: 'down' } },
        { say: 'saya', text: 'I ran because I was scared it would hit zero next to Sora.', shot: 'close:saya', face: { saya: 'sad' }, timer: { saya: 5 }, counter: { text: '0:00:05' } },
        { say: 'saya', text: "He's perfect. I'm not. I'm so tired of pretending.", shot: 'close:saya', face: { saya: 'cry' } },
        { say: 'kai', text: 'You snort when you laugh. You make faces at milk. You listen to terrible songs.', shot: 'close:kai', cut: true, face: { kai: 'happy' }, timer: { saya: 4 }, counter: { text: '0:00:04' } },
        { say: 'kai', text: "I've seen the real you since the first morning. That's why I'm at zero.", shot: 'close:kai', face: { kai: 'hopeful' } },
        { say: 'saya', text: 'Then why am I not?', shot: 'close:saya', cut: true, face: { saya: 'stunned' }, timer: { saya: 3 }, counter: { text: '0:00:03' } },
        { say: 'kai', text: "Because you haven't let me. Not all the way.", shot: 'two', face: { kai: 'neutral' } },
        { say: 'saya', text: 'This is what my hair actually looks like.', shot: 'close:saya', cut: true, face: { saya: 'nervous' }, timer: { saya: 2 }, counter: { text: '0:00:02' } },
        { say: 'kai', text: "It's nice. It looks like mine.", shot: 'close:kai', cut: true, face: { kai: 'grin' } },
        { hold: 1.2, shot: 'close:saya', cut: true, face: { saya: 'excited' }, timer: { saya: { from: 2, to: 0, dur: 1.0 } }, counter: { text: '0:00:00', delay: 1.0 } },
        { say: 'narrator', text: 'Zero.', shot: 'two', face: { saya: 'smitten', kai: 'smitten' } },
        { say: 'narrator', text: 'Not when she met you. When she let you see her.', shot: 'two' },
      ],
    },
    {
      id: 'morning', set: 'busstop', mood: 'day',
      counter: { label: 'HER TIMER', text: '0:00:00' },
      actors: { kai: { x: -0.4, z: 0.8, timer: 0 }, saya: { x: 0.45, z: 0.75, timer: 0 }, jun: { x: -4.5, z: 1.2, timer: '47y' } },
      beats: [
        { say: 'narrator', text: 'The next morning. Seven forty-one. The bus stop.', shot: 'wide', face: { kai: 'happy', saya: 'happy' }, label: '7:41 AM' },
        { say: 'saya', text: 'Coffee. Black. Like an old man.', shot: 'close:saya', cut: true, face: { saya: 'happy' }, pose: { saya: 'hold' } },
        { say: 'kai', text: 'You remembered.', shot: 'close:kai', cut: true, face: { kai: 'happy' } },
        { say: 'jun', text: 'Forty-six years, three hundred sixty-four days. Still relaxed.', shot: 'wide', cut: true, move: { jun: { x: -1.0, z: 1.1, dur: 1.4 } }, timer: { jun: '46y364d' }, face: { jun: 'deadpan' }, pose: { saya: 'down' } },
        { say: 'narrator', text: 'It was still a terrible song. You listened to it all the way to school.', shot: 'two', face: { kai: 'smitten', saya: 'smitten' } },
        { say: 'narrator', text: 'She also brought you a strawberry milk. As a joke. You drank all of it.', shot: 'close:saya', cut: true, face: { saya: 'grin' }, pose: { saya: 'hold' } },
        { hold: 3.0, shot: 'two', endCard: { line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' } },
      ],
    },
  ],
};
