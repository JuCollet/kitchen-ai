// A few kilobytes of UI inside someone else's chat: a plain dictionary, no i18next. The language
// comes from the host (BCP 47 locale), English by default.

const messages = {
  en: {
    stepShort: (n: number) => `Step ${n}`,
    connecting: 'Opening the recipe…',
    error: 'The recipe could not be shown.',
    servings: (n: number) => (n === 1 ? '1 serving' : `${n} servings`),
    minutes: (n: number) => `${n} min`,
    stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
    ingredients: 'Ingredients',
    forServings: (n: number) => (n === 1 ? 'For 1 serving' : `For ${n} servings`),
    previous: 'Previous',
    next: 'Next',
    done: 'Done',
    // Full sentences for screen readers; the short labels are shown on the buttons.
    start: 'Start the timer',
    startLabel: 'Start',
    pause: 'Pause the timer',
    pauseLabel: 'Pause',
    reset: 'Reset the timer',
    resetLabel: 'Reset',
    plusMinute: '+1 min',
    timeUp: 'Time is up',
    goToStep: (n: number) => `Go to step ${n}`,
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    finishedTitle: 'Enjoy your meal',
    finishedText: (title: string) => `You finished “${title}”.`,
    rate: 'Rate the recipe',
    rateIntro:
      'Rate it so your AI remembers: a score out of 10 and what you would change next time. It uses them for your next menus.',
    rateSent: 'Your AI asks you in the conversation.',
    rateUnavailable: 'Ask your AI in the conversation to rate the recipe.',
    doneMessage: (title: string) => `I finished cooking “${title}”. I'd like to rate it.`,
  },
  fr: {
    stepShort: (n: number) => `Étape ${n}`,
    connecting: 'Ouverture de la recette…',
    error: "La recette n'a pas pu être affichée.",
    servings: (n: number) => (n === 1 ? '1 portion' : `${n} portions`),
    minutes: (n: number) => `${n} min`,
    stepOf: (n: number, total: number) => `Étape ${n} sur ${total}`,
    ingredients: 'Ingrédients',
    forServings: (n: number) => (n === 1 ? 'Pour 1 portion' : `Pour ${n} portions`),
    previous: 'Précédente',
    next: 'Suivante',
    done: 'Terminé',
    start: 'Lancer le minuteur',
    startLabel: 'Lancer',
    pause: 'Mettre le minuteur en pause',
    pauseLabel: 'Pause',
    reset: 'Remettre le minuteur à zéro',
    resetLabel: 'À zéro',
    plusMinute: '+1 min',
    timeUp: 'Temps écoulé',
    goToStep: (n: number) => `Aller à l'étape ${n}`,
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    finishedTitle: 'Bon appétit',
    finishedText: (title: string) => `Vous avez terminé « ${title} ».`,
    rate: 'Noter la recette',
    rateIntro:
      'Notez-la pour que votre IA s’en souvienne : une note sur 10 et ce que vous changeriez la prochaine fois. Elle s’en sert pour vos prochains menus.',
    rateSent: 'Votre IA vous pose la question dans la conversation.',
    rateUnavailable: 'Demandez à votre IA, dans la conversation, de noter la recette.',
    doneMessage: (title: string) => `J'ai fini de cuisiner « ${title} ». Je voudrais la noter.`,
  },
  nl: {
    stepShort: (n: number) => `Stap ${n}`,
    connecting: 'Recept openen…',
    error: 'Het recept kon niet worden getoond.',
    servings: (n: number) => (n === 1 ? '1 portie' : `${n} porties`),
    minutes: (n: number) => `${n} min`,
    stepOf: (n: number, total: number) => `Stap ${n} van ${total}`,
    ingredients: 'Ingrediënten',
    forServings: (n: number) => (n === 1 ? 'Voor 1 portie' : `Voor ${n} porties`),
    previous: 'Vorige',
    next: 'Volgende',
    done: 'Klaar',
    start: 'Timer starten',
    startLabel: 'Start',
    pause: 'Timer pauzeren',
    pauseLabel: 'Pauze',
    reset: 'Timer resetten',
    resetLabel: 'Reset',
    plusMinute: '+1 min',
    timeUp: 'De tijd is om',
    goToStep: (n: number) => `Naar stap ${n}`,
    fullscreen: 'Volledig scherm',
    exitFullscreen: 'Volledig scherm verlaten',
    finishedTitle: 'Smakelijk',
    finishedText: (title: string) => `Je bent klaar met „${title}”.`,
    rate: 'Recept beoordelen',
    rateIntro:
      'Beoordeel het zodat je AI het onthoudt: een score op 10 en wat je de volgende keer anders zou doen. Je AI gebruikt dat voor je volgende menu’s.',
    rateSent: 'Je AI vraagt het je in het gesprek.',
    rateUnavailable: 'Vraag je AI in het gesprek om het recept te beoordelen.',
    doneMessage: (title: string) => `Ik ben klaar met „${title}”. Ik wil het beoordelen.`,
  },
} as const

export type Language = keyof typeof messages
export type Messages = (typeof messages)[Language]

export function languageOf(locale: string | undefined): Language {
  const language = locale?.slice(0, 2).toLowerCase()
  return language === 'fr' || language === 'nl' ? language : 'en'
}

export function messagesFor(language: Language): Messages {
  return messages[language]
}
