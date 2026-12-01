import { useId, useState } from "react";
import { t } from "ttag";

import { getDisplaySwitches } from "metabase/query_builder/selectors";
import { setDisplaySwitchSelection } from "metabase/querying/components/parameter-display-switch";
import { useDispatch, useSelector } from "metabase/redux";
import {
  ActionIcon,
  Box,
  Button,
  Checkbox,
  Flex,
  Icon,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "metabase/ui";

import S from "./DisplaySwitchSidebar.module.css";

export function DisplaySwitchSidebar({
  anotherSidebarOpen = false,
}: {
  anotherSidebarOpen?: boolean;
}) {
  const switches = useSelector(getDisplaySwitches);
  return (
    switches && (
      <DisplaySwitchPanel
        key={switches.key}
        switches={switches}
        anotherSidebarOpen={anotherSidebarOpen}
      />
    )
  );
}

function DisplaySwitchPanel({
  switches,
  anotherSidebarOpen,
}: {
  switches: NonNullable<ReturnType<typeof getDisplaySwitches>>;
  anotherSidebarOpen: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const [search, setSearch] = useState("");
  const panelId = useId();
  const dispatch = useDispatch();
  const { key, parameters, selectedIds } = switches;
  const total = parameters.length;
  const count = selectedIds.length;
  const title = t`Display switches`;
  const countLabel = t`${total} parameters, ${count} selected`;
  const searchLabel = t`Search parameters`;
  const toggleLabel = expanded
    ? t`Collapse display switches`
    : t`Expand display switches`;
  const toggleTooltip = expanded ? t`Collapse panel` : t`Expand panel`;
  const searchTerm = search.trim().toLocaleLowerCase();
  const visibleParameters = parameters.filter(({ name, slug }) =>
    `${name} ${slug}`.toLocaleLowerCase().includes(searchTerm),
  );

  const select = (ids: string[]) =>
    dispatch(setDisplaySwitchSelection({ key, ids }));

  return (
    <Box
      component="aside"
      aria-label={title}
      className={S.sidebar}
      data-another-sidebar-open={anotherSidebarOpen || undefined}
      data-collapsed={!expanded || undefined}
      w={expanded ? "min(17rem, 45vw)" : undefined}
    >
      <Flex
        align="center"
        justify={expanded ? "space-between" : "center"}
        gap="xs"
        className={S.header}
      >
        {expanded && (
          <Text component="h2" fw="bold">
            {title}
          </Text>
        )}
        <Tooltip label={toggleTooltip} position="left">
          <ActionIcon
            variant="subtle"
            color="brand"
            aria-label={toggleLabel}
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => setExpanded(!expanded)}
          >
            <Icon name={expanded ? "sidebar_open" : "sidebar_closed"} />
          </ActionIcon>
        </Tooltip>
      </Flex>
      {expanded ? (
        <Flex align="center" gap="xs" mt="xs" c="text-secondary">
          <Icon name="info" size={14} aria-hidden />
          <Text size="sm" aria-live="polite">
            {countLabel}
          </Text>
        </Flex>
      ) : (
        <Text
          size="sm"
          mt="md"
          ta="center"
          c="text-secondary"
          title={countLabel}
        >
          <span aria-hidden="true">
            {count}/{total}
          </span>
          <span className={S.screenReaderOnly}>{countLabel}</span>
        </Text>
      )}
      <Box id={panelId} hidden={!expanded}>
        <TextInput
          mt="md"
          value={search}
          placeholder={searchLabel}
          aria-label={searchLabel}
          leftSection={<Icon name="search" size={16} />}
          onChange={(event) => setSearch(event.currentTarget.value)}
        />
        <Flex gap="sm" mt="xs">
          <Button
            className={S.bulkButton}
            variant="outline"
            size="xs"
            onClick={() => select(parameters.map(({ id }) => id))}
          >
            {t`Select all`}
          </Button>
          <Button
            className={S.bulkButton}
            variant="outline"
            size="xs"
            onClick={() => select([])}
          >
            {t`Reset`}
          </Button>
        </Flex>
        <Stack gap="xs" mt="md" className={S.options}>
          {visibleParameters.map(({ id, name, slug }) => (
            <Checkbox
              key={id}
              label={name || slug}
              checked={selectedIds.includes(id)}
              onChange={(event) =>
                select(
                  event.currentTarget.checked
                    ? [...selectedIds, id]
                    : selectedIds.filter((selectedId) => selectedId !== id),
                )
              }
            />
          ))}
          {visibleParameters.length === 0 && (
            <Text size="sm" c="text-secondary">
              {t`No matching parameters`}
            </Text>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
