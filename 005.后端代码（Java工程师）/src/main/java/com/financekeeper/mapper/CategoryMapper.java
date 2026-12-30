package com.financekeeper.mapper;

import com.financekeeper.entity.Category;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** categories 表 Mapper */
@Mapper
public interface CategoryMapper {

    /** 有效分类（排除软删），可选按类型过滤 */
    List<Category> selectActiveByUser(@Param("userId") Long userId, @Param("type") String type);

    Category selectByIdAndUser(@Param("id") Long id, @Param("userId") Long userId);

    /** 该账号同类型「其他」分类（删除分类时记录归入目标） */
    Category selectOther(@Param("userId") Long userId, @Param("type") String type);

    int insert(Category category);

    int update(Category category);

    /** 软删除 */
    int softDelete(@Param("id") Long id, @Param("userId") Long userId);

    /** 删除分类时，把引用它的记录改挂到「其他」 */
    int reassignRecordsToOther(@Param("otherId") Long otherId, @Param("userId") Long userId,
                               @Param("categoryId") Long categoryId);
}
