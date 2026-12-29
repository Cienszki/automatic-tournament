// The privacy policy, sections 1 to 5: who holds the data, which, on what basis, why, and who else
// gets it. A legal document in Polish, so it is written here and not in the message catalogue.

import type { PolicySection } from './PrivacyPolicy';

export const POLICY_DATA: PolicySection[] = [
  {
    id: 'administrator',
    title: '1. Administrator danych osobowych',
    content: (
    <>
      <p>
        Administratorem Twoich danych osobowych jest{" "}
        <strong>Polish Dota 2 Inhouse (PD2IH)</strong>, organizacja prowadząca platformę
        turniejową dostępną pod adresem{" "}
        <strong>dota2inhouse.pl</strong>.
      </p>
      <p>
        W sprawach związanych z ochroną danych osobowych możesz skontaktować się z nami
        za pośrednictwem:
      </p>
      <ul>
        <li>Serwera Discord PD2IH – kanał <strong>#kontakt</strong></li>
        <li>Wiadomości prywatnej do administratora na platformie Discord</li>
      </ul>
      <p>
        Nie wyznaczyłiśmy Inspektora Ochrony Danych, gdyż nie jesteśmy podmiotem
        zobowiązanym do jego powołania na mocy art. 37 RODO.
      </p>
    </>
    ),
  },
  {
    id: 'dane',
    title: '2. Zakres i źródła przetwarzanych danych',
    content: (
    <>
      <p>
        W ramach świadczenia usług platformy przetwarzamy następujące kategorie danych:
      </p>
      <h4>a) Dane uwierzytelniające – Google OAuth</h4>
      <p>
        Przy logowaniu za pomocą konta Google otrzymujemy od usługi Google LLC następujące
        dane: imię i nazwisko (lub pseudonim konta Google), adres e&#8209;mail, adres URL zdjęcia
        profilowego oraz unikalny identyfikator konta Google (Google UID). Dane te są
        pobierane automatycznie w momencie wyrażenia przez Ciebie zgody na logowanie.
      </p>
      <h4>b) Dane profilu turnieju</h4>
      <p>
        Podczas rejestracji drużyny lub jako uczestnik turnieju możesz nam przekazać
        następujące dane: nick w grze (pseudonim), identyfikator lub adres profilu Steam,
        poziom MMR (rank), nazwa użytkownika Discord, preferowana rola w grze. W przypadku
        turniejów z limitem MMR możliwe jest przesłanie zrzutów ekranu potwierdzających
        poziom umiejętności.
      </p>
      <h4>c) Dane aktywności na platformie</h4>
      <p>
        Platforma przechowuje dane wygenerowane w trakcie korzystania z usług, w tym:
        składy drużyn fantasy i prognozy Pick&apos;em składane przez użytkownika, historię
        meczów i statystyki z rozegranych gier (KDA, GPM, XPM, obrażenia itp.) powiązane
        z identyfikatorem Steam, zgłoszenia jako standin, profil komentatora (adres Twitch,
        biogram).
      </p>
      <h4>d) Dane przesyłane dobrowolnie</h4>
      <p>
        Do platformy można przesłać pliki graficzne (logo drużyny, zrzuty ekranu MMR,
        logo turnieju). Pliki te są przechowywane w usłudze Firebase Storage.
      </p>
      <p>
        <strong>Nie przetwarzamy danych dotyczących płatności.</strong> Platforma nie
        pobiera opłat od użytkowników i nie gromadzi danych kart płatniczych ani danych
        przelewów bankowych.
      </p>
    </>
    ),
  },
  {
    id: 'podstawa',
    title: '3. Podstawa prawna przetwarzania',
    content: (
    <>
      <p>Przetwarzamy Twoje dane na następujących podstawach prawnych:</p>
      <ul>
        <li>
          <strong>Art. 6 ust. 1 lit. a RODO</strong> – zgoda osoby, której dane dotyczą.
          Logując się za pomocą konta Google, wyrażasz dobrowolną i świadomą zgodę na
          przetwarzanie danych udostępnianych przez Google. Zgoda może być wycofana w
          dowolnym momencie (patrz: punkt 7 – Twoje prawa).
        </li>
        <li>
          <strong>Art. 6 ust. 1 lit. b RODO</strong> – wykonanie umowy lub podjęcie
          działań przed jej zawarciem. Dane rejestracyjne drużyny i dane profilowe
          uczestnika przetwarzamy w celu umożliwienia Ci udziału w turnieju i korzystania
          z funkcji platformy.
        </li>
        <li>
          <strong>Art. 6 ust. 1 lit. f RODO</strong> – prawnie uzasadniony interes
          administratora. W zakresie prowadzenia statystyk turniejowych, zapewnienia
          bezpieczeństwa platformy i ochrony przed nadużyciami przetwarzamy dane w
          oparciu o nasz uzasadniony interes.
        </li>
      </ul>
    </>
    ),
  },
  {
    id: 'cel',
    title: '4. Cele przetwarzania danych',
    content: (
    <>
      <p>Twoje dane przetwarzamy wyłącznie w poniższych celach:</p>
      <ul>
        <li>Umożliwienie logowania i identyfikacji użytkownika na platformie</li>
        <li>Rejestracja i weryfikacja drużyn uczestniczących w turniejach</li>
        <li>Organizacja i przeprowadzenie rozgrywek turniejowych</li>
        <li>Wyświetlanie statystyk graczy i drużyn publicznie na platformie</li>
        <li>Obsługa funkcji Fantasy i Pick&apos;em</li>
        <li>Zarządzanie systemem standinów i komentatorów</li>
        <li>Wysyłanie komunikatów systemowych (powiadomienia platformowe)</li>
        <li>Zapewnienie bezpieczeństwa i integralności platformy</li>
      </ul>
      <p>
        Nie przetwarzamy Twoich danych w celach marketingowych ani nie przekazujemy ich
        podmiotom reklamowym.
      </p>
    </>
    ),
  },
  {
    id: 'odbiorcy',
    title: '5. Odbiorcy danych i przekazywanie do państw trzecich',
    content: (
    <>
      <p>
        Twoje dane są przetwarzane przez następujące podmioty działające jako nasi
        podprzetwarzający (<em>processors</em>):
      </p>
      <ul>
        <li>
          <strong>Google LLC (Firebase)</strong> – dostarczamy usługi w zakresie
          uwierzytelniania (Firebase Authentication), bazy danych (Cloud Firestore),
          przechowywania plików (Firebase Storage) oraz hostingu (Firebase Hosting).
          Google LLC ma siedzibę w USA. Transfer danych odbywa się na podstawie
          standardowych klauzul umownych (SCC) zatwierdzonych przez Komisję Europejską
          zgodnie z art. 46 ust. 2 lit. c RODO.
        </li>
        <li>
          <strong>Valve Corporation / OpenDota</strong> – dane statystyczne gier
          pobieramy z publicznego API OpenDota oraz API Valve (Dota 2 League API) na
          podstawie publicznych identyfikatorów meczów turniejowych. Nie przekazujemy
          tym podmiotom żadnych danych osobowych.
        </li>
      </ul>
      <p>
        Poza wymienionymi podmiotami nie udostępniamy Twoich danych osobowych żadnym
        stronom trzecim, chyba że jesteśmy do tego zobowiązani przepisami prawa.
      </p>
    </>
    ),
  },
];
