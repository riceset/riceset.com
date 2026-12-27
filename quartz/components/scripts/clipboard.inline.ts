document.addEventListener("nav", () => {
  const els = document.getElementsByTagName("pre")
  for (let i = 0; i < els.length; i++) {
    const codeBlock = els[i].getElementsByTagName("code")[0]
    if (codeBlock) {
      const source = (
        codeBlock.dataset.clipboard ? JSON.parse(codeBlock.dataset.clipboard) : codeBlock.innerText
      )
        .replace(/\n\n/g, "\n")
        // empty lines hold a space, so that they keep their height
        .replace(/^ $/gm, "")
      const button = document.createElement("button")
      button.className = "clipboard-button"
      button.type = "button"
      button.textContent = "copy"
      button.ariaLabel = "Copy code"
      let resetTimer: number | undefined
      function onClick() {
        navigator.clipboard.writeText(source).then(
          () => {
            button.textContent = "copied"
            button.ariaLabel = "Copied"
            button.classList.add("copied")
            window.clearTimeout(resetTimer)
            resetTimer = window.setTimeout(() => {
              button.textContent = "copy"
              button.ariaLabel = "Copy code"
              button.classList.remove("copied")
            }, 2000)
          },
          (error) => console.error(error),
        )
      }
      button.addEventListener("click", onClick)
      window.addCleanup(() => button.removeEventListener("click", onClick))
      els[i].prepend(button)
    }
  }
})
