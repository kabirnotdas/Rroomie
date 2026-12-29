// The house that fills up as someone answers. Each room is drawn in a 200 x 150
// box with its floor at 125, and each answer changes something in it.
import { memo, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { Profile, QuestionId } from '../matching/questionnaire.ts';

const ink = '#211833';
const purple = '#4B2A8C';
const coral = '#FF7A59';
const yellow = '#FFC93C';
const cream = '#FFF6E5';
const wood = '#A8623A';
const mint = '#7FD1B9';

type RoomProps = { get: (id: QuestionId) => number; profile: Profile };
const times = (count: number) => Array.from({ length: Math.max(0, count) }, (_, i) => i);

// Makes an object spring into place. Change `on` to play it again.
function Pop({ x, y, on, children }: { x: number; y: number; on: number; children: ReactNode }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    if (on < 0) return;
    let frame = 0;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 380);
      setScale(1 + 0.22 * Math.sin(t * Math.PI * 2) * (1 - t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on]);
  return <G transform={`translate(${x} ${y}) scale(${scale})`}>{children}</G>;
}

function Bedroom({ get }: RoomProps) {
  const bed = get('bedtime');
  const wake = get('wakeTime');
  const tidy = get('roomTidiness');
  const room = get('roomType');
  const privacy = get('privacy');
  const wall = ['#A898EE', '#8A78DC', '#6A57C2', '#4C3BA0', '#35277D'][bed] ?? '#B9ABF2';
  const sky = ['#FFB07C', '#8E7BD8', '#43358F', '#251A63', '#130C3D'][bed] ?? '#BFE6F5';
  const hour = ((5.5 + wake) / 12) * Math.PI * 2;
  return (
    <>
      <Rect width={200} height={125} fill={wall} />
      <Rect y={125} width={200} height={25} fill="#7A4A8F" />
      <Rect x={70} y={16} width={60} height={50} rx={4} fill={cream} />
      <Rect x={74} y={20} width={52} height={42} fill={sky} />
      {bed < 0 ? <Circle cx={110} cy={34} r={8} fill={yellow} /> : null}
      <Pop x={108} y={36} on={bed}>
        {bed >= 0 ? <Path d="M4 -9A9 9 0 1 0 9 4A8 8 0 0 1 4 -9Z" fill="#FFF1B8" /> : null}
      </Pop>
      {times(bed * 2).map((i) => (
        <Circle key={i} cx={79 + ((i * 17) % 42)} cy={25 + ((i * 11) % 31)} r={1.3} fill="#FFF" />
      ))}
      <Line x1={100} y1={20} x2={100} y2={62} stroke={cream} strokeWidth={3} />
      <Ellipse cx={100} cy={137} rx={52} ry={8} fill={coral} opacity={0.8} />
      {/* Bed, and a second one for people happy to share a room */}
      <Rect x={12} y={74} width={6} height={56} rx={3} fill={wood} />
      <Rect x={14} y={100} width={78} height={22} rx={4} fill={cream} />
      <Rect x={34} y={96} width={60} height={26} rx={6} fill={coral} />
      <Rect x={19} y={91} width={24} height={12} rx={6} fill="#FFF" />
      <Rect x={88} y={110} width={6} height={20} rx={3} fill={wood} />
      <Pop x={150} y={122} on={room}>
        {room === 2 ? (
          <>
            <Rect x={-36} y={-22} width={72} height={22} rx={4} fill={cream} />
            <Rect x={-36} y={-26} width={52} height={26} rx={6} fill={mint} />
            <Rect x={12} y={-31} width={22} height={12} rx={6} fill="#FFF" />
            <Rect x={34} y={-46} width={6} height={54} rx={3} fill={wood} />
          </>
        ) : (
          <>
            <Rect x={4} y={-78} width={42} height={84} rx={3} fill={wood} />
            <Line x1={25} y1={-74} x2={25} y2={2} stroke="#7E4526" strokeWidth={2} />
            <Circle cx={20} cy={-34} r={2} fill={yellow} />
            <Circle cx={30} cy={-34} r={2} fill={yellow} />
          </>
        )}
      </Pop>
      {/* Bedside table and alarm clock */}
      {room === 2 ? null : <Rect x={104} y={104} width={26} height={22} rx={2} fill="#C98652" />}
      <Pop x={room === 2 ? 50 : 117} y={room === 2 ? 52 : 94} on={wake}>
        <Circle r={10} fill={wake < 0 ? '#D9CFF5' : yellow} />
        <Circle r={7} fill="#FFF" />
        {wake >= 0 ? (
          <>
            <Line x1={0} y1={0} x2={Math.sin(hour) * 4.5} y2={-Math.cos(hour) * 4.5} stroke={ink} strokeWidth={1.8} />
            <Line x1={0} y1={0} x2={0} y2={5.5} stroke={ink} strokeWidth={1.2} />
          </>
        ) : null}
      </Pop>
      <Pop x={62} y={138} on={tidy}>
        {tidy === 0 ? (
          <>
            <Path d="M-34 4q4 -12 16 -8q10 -4 14 8z" fill={mint} />
            <Path d="M8 6q2 -10 12 -8q12 -2 14 8z" fill={yellow} />
            <Rect x={46} y={0} width={16} height={5} rx={2.5} fill="#FFF" />
          </>
        ) : null}
        {tidy === 1 ? <Path d="M8 6q2 -10 12 -8q12 -2 14 8z" fill={yellow} /> : null}
        {tidy === 2 ? (
          <>
            <Rect x={24} y={2} width={22} height={5} rx={2} fill={mint} />
            <Rect x={24} y={-4} width={22} height={5} rx={2} fill={yellow} />
            <Rect x={24} y={-10} width={22} height={5} rx={2} fill="#FFF" />
          </>
        ) : null}
      </Pop>
      <Pop x={165} y={32} on={privacy}>
        {privacy >= 0 ? (
          <>
            <Path d="M-10 -8L0 -18L10 -8" stroke={cream} strokeWidth={1.5} fill="none" />
            <Rect x={-25} y={-8} width={50} height={17} rx={3} fill={cream} />
            <SvgText y={4} fontSize={9} fontWeight="700" textAnchor="middle" fill={ink}>
              {['ASK FIRST', 'KNOCK', 'COME IN'][privacy]}
            </SvgText>
          </>
        ) : null}
      </Pop>
    </>
  );
}

function Study({ get, profile }: RoomProps) {
  const mode = get('workMode');
  const hours = get('workHours');
  const calls = get('callsAtHome');
  const books = profile.picks.languages?.length ?? 0;
  const bookColors = [coral, yellow, cream, purple, '#F4A9C4'];
  return (
    <>
      <Rect width={200} height={125} fill="#2FA08C" />
      <Rect y={125} width={200} height={25} fill="#1C6E63" />
      {/* Round window: day, both, or night */}
      <Circle cx={63} cy={42} r={25} fill={cream} />
      <Circle cx={63} cy={42} r={21} fill={hours === 2 ? '#1D1450' : '#A9E1F5'} />
      {hours === 1 ? <Path d="M63 21A21 21 0 0 1 63 63Z" fill="#1D1450" /> : null}
      <Pop x={63} y={42} on={hours}>
        {hours !== 2 ? <Circle cx={hours === 1 ? -9 : 0} r={7} fill={yellow} /> : null}
        {hours > 0 ? (
          <Path transform={`translate(${hours === 1 ? 9 : 0} 0)`} d="M2 -7A7 7 0 1 0 7 3A6 6 0 0 1 2 -7Z" fill="#FFF1B8" />
        ) : null}
      </Pop>
      {/* One book for each language */}
      <Rect x={92} y={50} width={98} height={5} rx={2} fill={wood} />
      {times(Math.min(books, 15)).map((i) => (
        <Rect key={i} x={95 + i * 6.2} y={24 + (i % 3) * 4} width={5.2} height={26 - (i % 3) * 4} rx={1} fill={bookColors[i % 5]} />
      ))}
      <Rect x={64} y={92} width={112} height={7} rx={2} fill={wood} />
      <Rect x={70} y={99} width={6} height={34} fill={wood} />
      <Rect x={164} y={99} width={6} height={34} fill={wood} />
      <Path d="M24 74q14 -6 18 4l5 28h-22z" fill={yellow} />
      <Rect x={22} y={104} width={32} height={8} rx={4} fill={yellow} />
      <Line x1={38} y1={112} x2={38} y2={130} stroke={ink} strokeWidth={4} />
      <Line x1={26} y1={132} x2={50} y2={132} stroke={ink} strokeWidth={4} strokeLinecap="round" />
      <Pop x={96} y={92} on={mode}>
        {mode >= 1 ? (
          <>
            <Rect x={-14} y={-22} width={32} height={20} rx={2} fill={ink} />
            <Rect x={-11} y={-19} width={26} height={14} fill="#A9E1F5" />
            <Rect x={-19} y={-3} width={42} height={3} rx={1.5} fill="#CFC8E0" />
          </>
        ) : null}
        {mode === 2 ? (
          <>
            <Rect x={28} y={-33} width={44} height={26} rx={2} fill={ink} />
            <Rect x={31} y={-30} width={38} height={20} fill={coral} />
            <Rect x={46} y={-7} width={8} height={7} fill={ink} />
          </>
        ) : null}
      </Pop>
      <Pop x={122} y={134} on={mode}>
        {mode === 0 || mode === 1 ? (
          <>
            <Path d="M-7 -22v-5h14v5" stroke={ink} strokeWidth={3} fill="none" />
            <Rect x={-18} y={-22} width={36} height={24} rx={4} fill="#7E4526" />
            <Rect x={-3} y={-14} width={6} height={6} rx={1} fill={yellow} />
          </>
        ) : null}
      </Pop>
      <Pop x={118} y={66} on={calls}>
        {calls >= 1 ? (
          <>
            <Path d="M-16 -9h32a5 5 0 0 1 5 5v7a5 5 0 0 1 -5 5h-20l-7 7v-7h-5a5 5 0 0 1 -5 -5v-7a5 5 0 0 1 5 -5z" fill="#FFF" />
            {times(calls + 1).map((i) => (
              <Circle key={i} cx={-8 + i * 8} cy={0} r={2.3} fill={purple} />
            ))}
          </>
        ) : null}
      </Pop>
    </>
  );
}

const friendColors = ['#FFC93C', '#7FD1B9', '#F4A9C4'];

function LivingRoom({ get }: RoomProps) {
  const parties = get('parties');
  const noise = get('nightNoise');
  const quiet = get('noiseTolerance');
  const alcohol = get('alcohol');
  const friends = get('friendsOver');
  const overnight = get('overnightGuests');
  const together = get('interaction');
  const sofa = [46, 74, 104][together] ?? 74;
  return (
    <>
      <Rect width={200} height={125} fill={parties === 2 ? '#C93F6E' : '#F58A6B'} />
      <Rect y={125} width={200} height={25} fill="#8E3B4F" />
      <Ellipse cx={84} cy={138} rx={quiet === 0 ? 80 : 62} ry={9} fill={['#FFE3A6', '#CDBDF0', mint][quiet] ?? '#F9B9A3'} />
      <Pop x={70} y={8} on={parties}>
        {parties >= 1 ? (
          <>
            <Path d="M-68 0Q0 26 66 0" stroke={cream} strokeWidth={1.5} fill="none" />
            {times(9).map((i) => {
              const x = -56 + i * 14;
              const y = 13 - (x * x) / 350;
              return <Path key={i} d={`M${x - 5} ${y}h10l-5 11z`} fill={[yellow, purple, mint][i % 3]} />;
            })}
          </>
        ) : (
          <>
            <Rect x={-26} y={14} width={48} height={34} rx={2} fill={cream} />
            <Path d="M-22 44l14 -18l10 11l7 -8l10 15z" fill={mint} />
            <Circle cx={10} cy={23} r={4} fill={yellow} />
          </>
        )}
      </Pop>
      {parties === 2 ? (
        <Pop x={162} y={26} on={parties}>
          <Line x1={0} y1={-26} x2={0} y2={-12} stroke={cream} strokeWidth={1.5} />
          <Circle r={13} fill="#E6E0FA" />
          <Path d="M-12 -5h24M-13 1h26M-11 7h22M-5 -12q-5 12 0 24M5 -12q5 12 0 24" stroke="#9A86D6" strokeWidth={1.2} fill="none" />
          <Path d="M-20 14l-14 22M18 16l12 18" stroke="#FFF1B8" strokeWidth={3} opacity={0.7} />
        </Pop>
      ) : null}
      {/* Friends behind the sofa */}
      <Pop x={72} y={96} on={friends}>
        {times(friends).map((i) => (
          <G key={i} transform={`translate(${(i - (friends - 1) / 2) * 27} 0)`}>
            <Path d="M-11 6v-14a11 11 0 0 1 22 0v14z" fill={friendColors[i]} />
            <Circle cy={-26} r={8.5} fill={['#8D5A3B', '#C68A5E', '#6E442B'][i]} />
            <Path d="M-9 -27a9 9 0 0 1 18 0q-9 -6 -18 0z" fill={ink} />
          </G>
        ))}
      </Pop>
      <Pop x={72} y={130} on={together}>
        <Rect x={-sofa / 2 - 8} y={-38} width={sofa + 16} height={26} rx={9} fill="#5B3AA6" />
        <Rect x={-sofa / 2 - 12} y={-26} width={14} height={24} rx={6} fill={purple} />
        <Rect x={sofa / 2 - 2} y={-26} width={14} height={24} rx={6} fill={purple} />
        <Rect x={-sofa / 2} y={-22} width={sofa} height={18} rx={4} fill="#7655C4" />
      </Pop>
      <Pop x={164} y={126} on={noise}>
        <Rect x={-13} y={-46} width={26} height={48} rx={4} fill={ink} />
        <Circle cy={-32} r={6} fill="#6A57C2" />
        <Circle cy={-13} r={9} fill="#6A57C2" />
        {times(noise).map((i) => (
          <Path key={i} d={`M${18 + i * 6} ${-32 - i * 5}q${6 + i * 3} ${9 + i * 5} 0 ${18 + i * 10}`} stroke={cream} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        ))}
      </Pop>
      <Pop x={136} y={132} on={alcohol}>
        <Rect x={-13} y={-14} width={26} height={4} rx={2} fill={wood} />
        <Path d="M-9 -10l-2 13M9 -10l2 13" stroke={wood} strokeWidth={2.5} />
        {alcohol >= 1 ? (
          <Path d="M-6 -14v-12l2 -4v-7h4v7l2 4v12z" fill="#1F7A5C" />
        ) : (
          <Path d="M-6 -14v-8h10v8zM4 -20h4v4h-4" fill={cream} stroke={cream} />
        )}
        {alcohol === 2 ? <Path d="M4 -27h7l-2 7h-3zM7 -20v5M4 -14h7" stroke={cream} strokeWidth={1.4} fill={yellow} /> : null}
      </Pop>
      <Pop x={36} y={143} on={overnight}>
        {times(overnight).map((i) => (
          <G key={i} transform={`translate(${i * 60} 0)`}>
            <Rect x={-26} y={-7} width={52} height={11} rx={5.5} fill={[mint, yellow][i]} />
            <Rect x={-25} y={-9} width={14} height={9} rx={4} fill="#FFF" />
          </G>
        ))}
      </Pop>
    </>
  );
}

function Kitchen({ get }: RoomProps) {
  const food = get('kitchenFood');
  const cooking = get('cooking');
  const dishes = get('dishes');
  const groceries = get('groceries');
  const cook = get('sharedCook');
  const cleaning = get('sharedCleaning');
  const help = get('houseHelp');
  const plates = dishes < 0 ? 0 : [6, 4, 2, 1][dishes];
  return (
    <>
      <Rect width={200} height={125} fill="#FFCF5C" />
      {times(9).map((i) => (
        <Rect key={i} x={2 + i * 16.5} y={62} width={14.5} height={14} fill="#FFE39B" />
      ))}
      <Rect y={125} width={200} height={25} fill="#C9743F" />
      <Rect x={8} y={18} width={62} height={30} rx={3} fill="#2FA08C" />
      <Line x1={39} y1={20} x2={39} y2={46} stroke="#1C6E63" strokeWidth={2} />
      {/* Fridge */}
      <Rect x={154} y={34} width={40} height={98} rx={5} fill={cream} />
      <Line x1={154} y1={68} x2={194} y2={68} stroke="#D8C7A8" strokeWidth={2} />
      <Rect x={159} y={50} width={3} height={12} rx={1.5} fill={ink} />
      <Rect x={159} y={75} width={3} height={18} rx={1.5} fill={ink} />
      <Pop x={177} y={92} on={groceries}>
        {groceries === 0 ? (
          <>
            <Rect x={-10} y={-8} width={9} height={11} fill={coral} />
            <Rect x={3} y={-8} width={9} height={11} fill={mint} />
          </>
        ) : null}
        {groceries >= 1 ? (
          <Path transform={`scale(${groceries === 2 ? 1.35 : 0.85})`} d="M0 8C-16 -3 -7 -14 0 -6C7 -14 16 -3 0 8Z" fill={coral} />
        ) : null}
      </Pop>
      <Rect x={6} y={90} width={142} height={42} fill="#2FA08C" />
      <Rect x={2} y={84} width={150} height={7} rx={2} fill={cream} />
      <Line x1={53} y1={94} x2={53} y2={130} stroke="#1C6E63" strokeWidth={2} />
      <Line x1={101} y1={94} x2={101} y2={130} stroke="#1C6E63" strokeWidth={2} />
      <Pop x={30} y={84} on={cooking}>
        <Rect x={-16} y={-16} width={32} height={16} rx={3} fill={coral} />
        <Rect x={-19} y={-19} width={38} height={4} rx={2} fill="#C94A2E" />
        <Circle cy={-21} r={2.5} fill="#C94A2E" />
        {times(cooking + 1).map((i) => (
          <Path key={i} d={`M${-9 + i * 9} -25q-4 -5 0 -9t0 -9`} stroke="#FFF" strokeWidth={2.5} fill="none" strokeLinecap="round" />
        ))}
      </Pop>
      <Pop x={78} y={84} on={food}>
        <Path d="M-15 -9h30q-3 9 -15 9t-15 -9z" fill="#FFF" />
        {food >= 0 ? <Path d="M-9 -9l3 -14l6 14z" fill="#F08030" /> : null}
        {food >= 0 ? <Path d="M-6 -23q-3 -6 -4 -7M-6 -23q1 -6 3 -7" stroke="#2F9E5B" strokeWidth={2} /> : null}
        {food >= 1 ? <Ellipse cx={3} cy={-12} rx={4.5} ry={6} fill="#FFFDF5" stroke="#E3D2B0" /> : null}
        {food === 2 ? (
          <>
            <Line x1={13} y1={-9} x2={17} y2={-24} stroke="#FFF" strokeWidth={3} strokeLinecap="round" />
            <Ellipse cx={11} cy={-11} rx={5.5} ry={6} fill="#9C5330" />
          </>
        ) : null}
      </Pop>
      <Pop x={125} y={84} on={dishes}>
        {times(plates).map((i) => (
          <Ellipse key={i} cx={(i % 2) * 2} cy={-3 - i * 4.5} rx={14} ry={3} fill="#FFF" stroke="#B9A9E8" strokeWidth={1.2} />
        ))}
        {dishes === 3 ? <Path d="M9 -20l2 5l5 2l-5 2l-2 5l-2 -5l-5 -2l5 -2z" fill="#FFF" /> : null}
      </Pop>
      <Pop x={112} y={22} on={cleaning}>
        {times(cleaning).map((i) => (
          <Path key={i} transform={`translate(${-22 + i * 22} ${(i % 2) * 14})`} d="M0 -9l2.5 6.5l6.5 2.5l-6.5 2.5l-2.5 6.5l-2.5 -6.5l-6.5 -2.5l6.5 -2.5z" fill="#FFF" />
        ))}
      </Pop>
      <Pop x={174} y={34} on={cook}>
        {cook >= 1 ? (
          <Path d="M-11 0v-8a8 8 0 0 1 3 -14a9 9 0 0 1 16 0a8 8 0 0 1 3 14v8z" fill="#FFF" stroke="#E3D2B0" opacity={cook === 1 ? 0.65 : 1} />
        ) : null}
      </Pop>
      <Pop x={146} y={140} on={help}>
        {help >= 1 ? (
          <>
            <Line x1={0} y1={-10} x2={-8} y2={-72} stroke={wood} strokeWidth={3} strokeLinecap="round" />
            <Path d="M-7 -14h13l4 16h-19z" fill={help === 2 ? purple : '#9A86D6'} />
          </>
        ) : null}
      </Pop>
    </>
  );
}

function Hall({ get, profile }: RoomProps) {
  const looking = get('situation');
  const move = get('moveIn');
  const stay = get('stay');
  const min = get('rentMin');
  const max = get('rentMax');
  const bills = get('bills');
  const areas = profile.picks.areas ?? [];
  const boxes = move < 0 ? 0 : 4 - move;
  const coins = max >= 0 ? max + 1 : min + 1;
  const sign = areas.length > 1 ? `${areas[0]} +${areas.length - 1}` : (areas[0] ?? 'Bengaluru');
  return (
    <>
      <Rect width={200} height={125} fill="#D9CCF7" />
      <Rect y={125} width={200} height={25} fill="#8D78C9" />
      <Pop x={92} y={19} on={areas.length}>
        <Rect x={-62} y={-12} width={124} height={22} rx={5} fill="#1F7A5C" />
        <SvgText y={4} fontSize={11} fontWeight="700" textAnchor="middle" fill="#FFF">
          {sign}
        </SvgText>
      </Pop>
      <Path d="M66 126v-62a26 26 0 0 1 52 0v62z" fill={purple} />
      <Path d="M76 78v-14a16 16 0 0 1 32 0v14z" fill={looking < 0 ? '#CDBDF0' : yellow} />
      <Circle cx={109} cy={96} r={3} fill={yellow} />
      <Rect x={62} y={127} width={60} height={8} rx={3} fill={coral} />
      <Pop x={32} y={62} on={looking}>
        {looking === 0 || looking === 1 ? (
          <>
            <Circle cy={-4} r={7} fill="none" stroke={ink} strokeWidth={4} />
            <Path d="M0 4v20M0 16h7M0 23h7" stroke={ink} strokeWidth={4} />
          </>
        ) : null}
        {looking === 2 ? (
          <>
            <Circle cy={2} r={11} fill="#FFF" stroke={ink} strokeWidth={4} />
            <Line x1={8} y1={11} x2={17} y2={22} stroke={ink} strokeWidth={5} strokeLinecap="round" />
          </>
        ) : null}
      </Pop>
      {/* The sooner the move, the more boxes are packed */}
      <Pop x={32} y={138} on={move}>
        {times(boxes).map((i) => (
          <G key={i} transform={`translate(${[-12, 14, -4, 12][i]} ${[0, 0, -20, -20][i]})`}>
            <Rect x={-12} y={-20} width={24} height={20} rx={1} fill="#D99A5B" stroke="#B97A3E" />
            <Rect x={-3} y={-20} width={6} height={20} fill="#F0C08A" />
          </G>
        ))}
      </Pop>
      {/* The longer the stay, the taller the plant */}
      <Pop x={138} y={134} on={stay}>
        <Path d="M-9 -14h18l-3 15h-12z" fill={coral} />
        <Line x1={0} y1={-14} x2={0} y2={-22 - Math.max(stay, 0) * 13} stroke="#1F7A5C" strokeWidth={3} />
        {times(Math.max(stay, 0) + 1).map((i) => (
          <Path key={i} d={`M0 ${-20 - i * 13}q-13 -1 -13 -11q12 0 13 11q1 -11 13 -11q0 10 -13 11`} fill="#2F9E5B" />
        ))}
      </Pop>
      <Pop x={175} y={136} on={coins}>
        {times(coins).map((i) => (
          <Ellipse key={i} cy={-5 - i * 3.8} rx={11} ry={3.6} fill={yellow} stroke="#D99A1B" strokeWidth={1} />
        ))}
        <Path d="M-14 -44h28v42a4 4 0 0 1 -4 4h-20a4 4 0 0 1 -4 -4z" fill="#FFF" opacity={0.4} />
        <Rect x={-15} y={-48} width={30} height={5} rx={2.5} fill={purple} />
      </Pop>
      <Pop x={160} y={48} on={bills}>
        {bills >= 0 ? (
          <>
            <Path d="M-10 -8a10 10 0 1 1 20 0q0 6 -5 10v5h-10v-5q-5 -4 -5 -10z" fill={yellow} />
            <Rect x={-5} y={8} width={10} height={5} rx={2} fill={ink} />
            {bills !== 1 ? (
              <SvgText y={-3} fontSize={12} fontWeight="700" textAnchor="middle" fill={ink}>
                {bills === 0 ? '½' : '₹'}
              </SvgText>
            ) : null}
          </>
        ) : null}
      </Pop>
    </>
  );
}

function Veranda({ get }: RoomProps) {
  const smokes = get('smokes');
  const smokeOk = get('smokingComfort');
  const pet = get('pets');
  const petOk = get('petComfort');
  return (
    <>
      <Rect width={200} height={125} fill="#A6DFF0" />
      <Circle cx={168} cy={28} r={13} fill={yellow} />
      <Path d="M0 100q30 -34 62 -12q30 -36 70 -4q34 -26 68 6v36h-200z" fill="#69BF8B" />
      <Rect y={125} width={200} height={25} fill="#C9743F" />
      {times(13).map((i) => (
        <Rect key={i} x={3 + i * 16} y={98} width={3} height={28} fill="#FFF" />
      ))}
      <Rect y={94} width={200} height={5} fill="#FFF" />
      <Path d="M12 116h24l-4 22h-16z" fill={purple} />
      <Path d="M24 116q-18 -12 -14 -30q14 8 14 30q0 -26 16 -32q4 20 -16 32" fill="#1F7A5C" />
      <Pop x={62} y={136} on={smokes}>
        {smokes >= 1 ? (
          <>
            <Rect x={-13} y={-24} width={26} height={4} rx={2} fill={ink} />
            <Path d="M-9 -20l-2 22M9 -20l2 22" stroke={ink} strokeWidth={2.5} />
            <Ellipse cy={-26} rx={9} ry={3} fill="#8C86A0" />
            <Rect x={0} y={-31} width={13} height={3} fill="#FFF" />
            {times(smokes).map((i) => (
              <Path key={i} d={`M${12 + i * 5} -34q-5 -6 0 -12t0 -12`} stroke="#8C86A0" strokeWidth={2.5} fill="none" strokeLinecap="round" />
            ))}
          </>
        ) : null}
        {smokes === 0 ? (
          <>
            <Path d="M-9 -14h18l-3 16h-12z" fill={coral} />
            {times(3).map((i) => (
              <G key={i}>
                <Line x1={0} y1={-14} x2={-10 + i * 10} y2={-28 - (i % 2) * 8} stroke="#1F7A5C" strokeWidth={2} />
                <Circle cx={-10 + i * 10} cy={-30 - (i % 2) * 8} r={5.5} fill={[yellow, '#F4A9C4', '#FFF'][i]} />
              </G>
            ))}
          </>
        ) : null}
      </Pop>
      <Pop x={92} y={40} on={smokeOk}>
        {smokeOk >= 0 ? (
          <>
            <Circle r={17} fill="#FFF" stroke={smokeOk === 0 ? '#D9342B' : '#2F9E5B'} strokeWidth={4} />
            <Rect x={-10} y={-1} width={15} height={4.5} fill={ink} />
            <Rect x={6} y={-1} width={4} height={4.5} fill={coral} />
            {smokeOk === 0 ? <Line x1={-11} y1={-11} x2={11} y2={11} stroke="#D9342B" strokeWidth={4} /> : null}
            {smokeOk > 0 ? <Path d="M8 -4q-3 -3 0 -6" stroke={ink} strokeWidth={1.6} fill="none" /> : null}
          </>
        ) : null}
      </Pop>
      <Pop x={132} y={138} on={pet}>
        {pet === 1 ? (
          <>
            <Path d="M22 -6q16 -2 12 -20" stroke="#D98A3D" strokeWidth={6} fill="none" strokeLinecap="round" />
            <Path d="M-8 2q-4 -28 16 -28q18 0 18 28z" fill="#F0A04B" />
            <Circle cx={0} cy={-34} r={13} fill="#F0A04B" />
            <Path d="M-12 -38l0 -14l10 6zM12 -38l0 -14l-10 6z" fill="#F0A04B" />
            <Circle cx={-5} cy={-35} r={1.8} fill={ink} />
            <Circle cx={5} cy={-35} r={1.8} fill={ink} />
            <Path d="M-4 -29q4 4 8 0" stroke={ink} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          </>
        ) : null}
      </Pop>
      <Pop x={180} y={140} on={petOk}>
        {petOk === 1 ? (
          <>
            <Path d="M-14 -11h28l4 12h-36z" fill={coral} />
            <Ellipse cy={-11} rx={13} ry={3.5} fill="#7E4526" />
          </>
        ) : null}
      </Pop>
    </>
  );
}

const rooms = [
  { Room: Bedroom, x: 0, y: 0 },
  { Room: Study, x: 200, y: 0 },
  { Room: LivingRoom, x: 0, y: 150 },
  { Room: Kitchen, x: 200, y: 150 },
  { Room: Hall, x: 0, y: 300 },
  { Room: Veranda, x: 200, y: 300 },
];

export const HouseArt = memo(function HouseArt({ profile }: { profile: Profile }) {
  const get = (id: QuestionId) => profile.answers[id] ?? -1;
  return (
    <G>
      <Rect x={300} y={-74} width={30} height={50} fill="#C94A2E" />
      <Path d="M-22 2L200 -92L422 2Z" fill={coral} />
      <Circle cx={200} cy={-38} r={17} fill={cream} />
      <Circle cx={200} cy={-38} r={12} fill={yellow} />
      {rooms.map(({ Room, x, y }) => (
        <G key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <Room get={get} profile={profile} />
        </G>
      ))}
      <Path d="M0 0h400v450h-400zM200 0v450M0 150h400M0 300h400" stroke={cream} strokeWidth={8} fill="none" />
      <Rect x={-30} y={450} width={460} height={14} rx={4} fill="#1F7A5C" />
    </G>
  );
});
