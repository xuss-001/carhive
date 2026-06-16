import { ComponentProps } from "react"

import { getLocations } from "@/db/queries/location-repository"

import { SearchPanel } from "./search-panel"

type SearchPanelWrapperProps = Omit<ComponentProps<typeof SearchPanel>, "locations">

export async function SearchPanelWrapper(props: SearchPanelWrapperProps) {
  const locations = await getLocations()

  if (!locations) return null

  return <SearchPanel locations={locations} {...props} />
}
