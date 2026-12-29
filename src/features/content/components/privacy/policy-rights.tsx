// The privacy policy, sections 6 to 10: how long data is kept, the visitor's rights, cookies,
// safety and changes of the policy. In Polish, as the sections before (policy-data.tsx).

import type { PolicySection } from './PrivacyPolicy';

export const POLICY_RIGHTS: PolicySection[] = [
  {
    id: 'retencja',
    title: '6. Okres przechowywania danych',
    content: (
    <>
      <p>Twoje dane osobowe przechowujemy przez następujące okresy:</p>
      <ul>
        <li>
          <strong>Dane konta (profil użytkownika):</strong> przez czas posiadania konta
          na platformie. Po usunięciu konta dane są usuwane w ciągu 30 dni.
        </li>
        <li>
          <strong>Dane drużyn i uczestników archiwizowanych turniejów:</strong> dane
          historyczne meczów i statystyki mogą być przechowywane bezterminowo jako
          archiwum turniejowe, w postaci zanonimizowanej lub w powiązaniu z nickiem
          w grze (bez danych kontaktowych).
        </li>
        <li>
          <strong>Zrzuty ekranu MMR:</strong> usuwane po zakończeniu weryfikacji, nie
          później niż 90 dni od zakończenia turnieju.
        </li>
        <li>
          <strong>Logi techniczne:</strong> przechowywane maksymalnie przez 90 dni.
        </li>
      </ul>
      <p>
        Możesz w dowolnym momencie złożyć wniosek o usunięcie swoich danych osobowych
        (patrz: punkt 7).
      </p>
    </>
    ),
  },
  {
    id: 'prawa',
    title: '7. Twoje prawa',
    content: (
    <>
      <p>
        Na podstawie RODO przysługują Ci następujące prawa w odniesieniu do Twoich
        danych osobowych:
      </p>
      <ul>
        <li>
          <strong>Prawo dostępu (art. 15 RODO)</strong> – możesz uzyskać potwierdzenie,
          czy i jakie dane na Twój temat przetwarzamy, oraz uzyskać ich kopię.
        </li>
        <li>
          <strong>Prawo do sprostowania (art. 16 RODO)</strong> – możesz żądać poprawienia
          lub uzupełnienia nieprawidłowych lub niekompletnych danych.
        </li>
        <li>
          <strong>Prawo do usunięcia danych (art. 17 RODO)</strong> – możesz żądać
          usunięcia swoich danych, gdy nie są już niezbędne do celów, w których zostały
          zebrane, wycofałeś zgodę lub przetwarzanie odbywa się niezgodnie z prawem.
        </li>
        <li>
          <strong>Prawo do ograniczenia przetwarzania (art. 18 RODO)</strong> – możesz
          żądać ograniczenia przetwarzania w przypadkach określonych w RODO.
        </li>
        <li>
          <strong>Prawo do przenoszenia danych (art. 20 RODO)</strong> – możesz otrzymać
          swoje dane w ustrukturyzowanym formacie nadającym się do odczytu maszynowego.
        </li>
        <li>
          <strong>Prawo sprzeciwu (art. 21 RODO)</strong> – możesz sprzeciwić się
          przetwarzaniu danych opartemu na uzasadnionym interesie administratora.
        </li>
        <li>
          <strong>Prawo do wycofania zgody</strong> – w przypadkach, gdy przetwarzanie
          odbywa się na podstawie zgody, możesz ją wycofać w dowolnym momencie bez
          podania przyczyny, co nie wpływa na zgodność z prawem przetwarzania dokonanego
          przed jej wycofaniem.
        </li>
      </ul>
      <p>
        Aby skorzystać z przysługujących praw, skontaktuj się z nami przez Discord
        (patrz: punkt 1). Odpowiemy na Twoje żądanie bez zbędnej zwłoki, nie później
        niż w ciągu 30 dni. W razie stwierdzenia naruszenia przepisów RODO przysługuje
        Ci prawo wniesienia skargi do{" "}
        <strong>Prezesa Urzędu Ochrony Danych Osobowych (PUODO)</strong>,
        ul. Stawki 2, 00&#8209;193 Warszawa.
      </p>
    </>
    ),
  },
  {
    id: 'cookies',
    title: '8. Pliki cookies i technologie śledzące',
    content: (
    <>
      <p>
        Platforma wykorzystuje pliki cookies wyłącznie w celach technicznych i
        funkcjonalnych:
      </p>
      <ul>
        <li>
          <strong>Cookies sesji:</strong> niezbędne do utrzymania zalogowanej sesji
          użytkownika. Są usuwane po zamknięciu przeglądarki lub po wylogowaniu.
        </li>
        <li>
          <strong>Cookies preferencji:</strong> przechowują wybrane przez Ciebie
          ustawienia (np. język interfejsu). Ważność do 12 miesięcy.
        </li>
      </ul>
      <p>
        <strong>Nie stosujemy plików cookies śledzących, reklamowych ani narzędzi
        analityki stron trzecich</strong> (takich jak Google Analytics, Meta Pixel itp.).
      </p>
      <p>
        Możesz zarządzać plikami cookies za pomocą ustawień swojej przeglądarki
        internetowej. Wyłączenie cookies sesji może uniemożliwić korzystanie z platformy.
      </p>
    </>
    ),
  },
  {
    id: 'bezpieczenstwo',
    title: '9. Bezpieczeństwo danych',
    content: (
    <>
      <p>
        Stosujemy odpowiednie środki techniczne i organizacyjne w celu ochrony Twoich
        danych przed nieuprawnionym dostępem, utratą, zniszczeniem lub ujawnieniem:
      </p>
      <ul>
        <li>Transmisja danych odbywa się wyłącznie przez szyfrowane połączenie HTTPS</li>
        <li>
          Dostęp do danych administracyjnych jest ograniczony i przyznawany tylko
          upoważnionym osobom
        </li>
        <li>
          Korzystamy z reguł bezpieczeństwa Firestore ograniczających dostęp do danych
          wyłącznie do uprawnionych użytkowników
        </li>
        <li>
          Uwierzytelnianie realizowane jest przez Google OAuth – nie przechowujemy haseł
          użytkowników
        </li>
      </ul>
      <p>
        W przypadku wykrycia naruszenia ochrony danych osobowych, które może powodować
        wysokie ryzyko naruszenia praw i wolności osób fizycznych, poinformujemy Cię
        bez zbędnej zwłoki zgodnie z art. 34 RODO.
      </p>
    </>
    ),
  },
  {
    id: 'zmiany',
    title: '10. Zmiany polityki prywatności',
    content: (
    <>
      <p>
        Niniejsza polityka prywatności może być aktualizowana w związku ze zmianami
        przepisów prawa, zmianami w zakresie przetwarzanych danych lub rozwojem platformy.
      </p>
      <p>
        O istotnych zmianach będziemy informować za pośrednictwem serwera Discord PD2IH
        oraz przez komunikat wyświetlany na stronie głównej platformy. Data ostatniej
        aktualizacji jest zawsze widoczna na górze niniejszego dokumentu.
      </p>
      <p>
        Dalsze korzystanie z platformy po wejściu w życie zmienionej polityki
        prywatności oznacza akceptację tych zmian.
      </p>
    </>
    ),
  },
];
