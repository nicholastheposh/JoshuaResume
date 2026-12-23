<script setup lang="ts">
import { ref } from 'vue'

useHead({
  title: 'Play Disc Raider | Joshua Bederaux-Cayne',
  meta: [{ name: 'description', content: 'Play Disc Raider, a browser-based aerial arcade adventure.' }],
})

const baseURL = useRuntimeConfig().app.baseURL.replace(/\/?$/, '/')
const gameVersion = '20261220-lift-feedback'
const gameURL = `${baseURL}games/disc-raider/Play.html?v=${gameVersion}`
const gameFrame = ref<HTMLIFrameElement | null>(null)
const fullscreenError = ref('')

async function enterFullscreen() {
  fullscreenError.value = ''
  if (!gameFrame.value?.requestFullscreen) {
    fullscreenError.value = 'Fullscreen is not available in this browser. You can open the game in its own tab instead.'
    return
  }

  try {
    await gameFrame.value.requestFullscreen()
    gameFrame.value.focus()
  } catch {
    fullscreenError.value = 'Could not enter fullscreen. You can open the game in its own tab instead.'
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#12031e] text-slate-100">
    <main class="mx-auto max-w-7xl px-6 py-10 lg:px-12 lg:py-16">
      <NuxtLink to="/" class="inline-flex items-center gap-2 text-sm font-semibold text-pink-300 transition hover:text-pink-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pink-300">
        &larr; Back to website
      </NuxtLink>

      <header class="mt-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.3em] text-pink-300/80">Featured project / Browser game</p>
          <h1 class="mt-3 text-4xl font-black tracking-tight text-white sm:text-5xl">Play Disc Raider</h1>
          <p class="mt-4 max-w-2xl leading-7 text-pink-200/85">Take to the skies in an action-packed arcade adventure. Click inside the game to play.</p>
        </div>
        <button type="button" class="rounded-2xl bg-pink-500 px-6 py-3 font-semibold text-slate-950 shadow-xl shadow-pink-500/20 transition hover:bg-pink-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pink-300" @click="enterFullscreen">
          Play fullscreen
        </button>
        <a data-disc-raider-top-link="true" :href="gameURL" target="_blank" rel="noopener" class="font-semibold text-pink-300 underline decoration-pink-500/50 underline-offset-4 hover:text-pink-100">Open game in a new tab (recommended for mobile)</a>
</header>

      <p v-if="fullscreenError" role="alert" class="mt-5 text-sm text-pink-200">{{ fullscreenError }}</p>

      <div class="mt-8 overflow-hidden rounded-[2rem] border border-pink-400/25 bg-slate-950 shadow-2xl shadow-pink-500/10">
        <iframe ref="gameFrame" :src="gameURL" title="Disc Raider game" allowfullscreen class="block h-[60vh] min-h-[400px] w-full border-0 lg:h-[75vh]" />
      </div>

      <div class="mt-6 flex flex-wrap items-start justify-between gap-4 text-sm leading-6 text-slate-300">
        <p>Play with a keyboard and mouse or an Xbox controller. Press Esc or Menu for the in-game controls and pause menu.</p>
        <a :href="gameURL" target="_blank" rel="noopener" class="font-semibold text-pink-300 underline decoration-pink-500/50 underline-offset-4 hover:text-pink-100">Open game in a new tab (recommended for mobile)</a>
      </div>
    </main>
  </div>
</template>
