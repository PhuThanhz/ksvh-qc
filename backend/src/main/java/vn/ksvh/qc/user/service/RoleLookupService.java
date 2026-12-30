package vn.ksvh.qc.user.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.user.api.RoleLookupApi;
import vn.ksvh.qc.user.api.RoleRef;
import vn.ksvh.qc.user.domain.RoleRepository;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
class RoleLookupService implements RoleLookupApi {

    private final RoleRepository roleRepository;

    @Override
    public Map<Long, RoleRef> findRefs(Collection<Long> ids) {
        List<Long> distinct = ids.stream().filter(Objects::nonNull).distinct().toList();
        return distinct.isEmpty() ? Map.of() : roleRepository.findAllById(distinct).stream()
                .map(r -> new RoleRef(r.getId(), r.getCode(), r.getName()))
                .collect(Collectors.toMap(RoleRef::id, Function.identity()));
    }
}
